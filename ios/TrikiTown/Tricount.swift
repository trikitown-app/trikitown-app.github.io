// Traer un grupo de Tricount (docs/IMPORTAR.md). La página manda la clave del enlace compartido por el puente `tricount`
// y recibe el grupo tal como lo da Tricount ({ Registry }). La llamada sale del propio teléfono: Tricount no tiene
// API pública y no deja entrar desde servidores (Supabase), pero sí desde su app, que hace esto mismo:
// abre una sesión anónima de «participante» con una clave RSA nueva y pide el grupo por su clave pública.
// No se guarda nada: ni la sesión ni el grupo. Qué es cada cosa lo decide la web (src/domain/importa.js).
import Foundation
import Security
import WebKit

final class Tricount: NSObject, WKScriptMessageHandlerWithReply {
    private static let base = URL(string: "https://api.tricount.bunq.com")!
    /// bunq rechaza versiones de su app que ya no admite («Please update your app»): si pasa, subir esta.
    private static let agente = "com.bunq.tricount.android:RELEASE:14.8.1:14080100:ANDROID:14:C"

    func userContentController(_ c: WKUserContentController, didReceive mensaje: WKScriptMessage, replyHandler: @escaping (Any?, String?) -> Void) {
        guard mensaje.frameInfo.isMainFrame, mensaje.frameInfo.securityOrigin.protocol == VistaWeb.esquema,
              let cuerpo = mensaje.body as? [String: Any], let clave = cuerpo["clave"] as? String,
              clave.range(of: "^[A-Za-z0-9_-]{6,64}$", options: .regularExpression) != nil else {
            return replyHandler(nil, "clave")
        }
        Task {
            let (grupo, error) = await Self.lee(clave)
            await MainActor.run { replyHandler(grupo, error) }
        }
    }

    /// El grupo ({ Registry }) o el error: «no-existe», «tricount» (respondió mal) o «red» (sin conexión).
    private static func lee(_ clave: String) async -> ([String: Any]?, String?) {
        guard let pem = clavePublica() else { return (nil, "tricount") }
        let instalacion = UUID().uuidString.lowercased()
        func peticion(_ ruta: String, token: String? = nil) -> URLRequest {
            var p = URLRequest(url: URL(string: ruta, relativeTo: base)!, timeoutInterval: 30)
            p.setValue(agente, forHTTPHeaderField: "User-Agent")
            p.setValue(instalacion, forHTTPHeaderField: "app-id")
            p.setValue(UUID().uuidString.lowercased(), forHTTPHeaderField: "X-Bunq-Client-Request-Id")
            p.setValue("application/json", forHTTPHeaderField: "Content-Type")
            if let token { p.setValue(token, forHTTPHeaderField: "X-Bunq-Client-Authentication") }
            return p
        }
        do {
            var alta = peticion("/v1/session-registry-installation")
            alta.httpMethod = "POST"
            alta.httpBody = try JSONSerialization.data(withJSONObject: [
                "app_installation_uuid": instalacion, "client_public_key": pem, "device_description": "Android",
            ])
            let (datos, r1) = try await URLSession.shared.data(for: alta)
            guard (r1 as? HTTPURLResponse)?.statusCode == 200,
                  let partes = (try? JSONSerialization.jsonObject(with: datos) as? [String: Any])?["Response"] as? [[String: Any]],
                  let token = partes.lazy.compactMap({ ($0["Token"] as? [String: Any])?["token"] as? String }).first,
                  let usuario = partes.lazy.compactMap({ p in
                      ["UserPerson", "UserRegistryAnonymous", "UserCompany", "UserApiKey"].lazy.compactMap { (p[$0] as? [String: Any])?["id"] }.first
                  }).first else { return (nil, "tricount") }

            let ruta = "/v1/user/\(usuario)/registry?public_identifier_token=\(clave)"
            let (grupo, r2) = try await URLSession.shared.data(for: peticion(ruta, token: token))
            let estado = (r2 as? HTTPURLResponse)?.statusCode ?? 0
            if estado == 404 { return (nil, "no-existe") }
            guard estado == 200,
                  let registro = ((try? JSONSerialization.jsonObject(with: grupo) as? [String: Any])?["Response"] as? [[String: Any]])?
                      .lazy.compactMap({ $0["Registry"] as? [String: Any] }).first else { return (nil, estado == 200 ? "no-existe" : "tricount") }
            return (["Registry": registro], nil)
        } catch {
            return (nil, "red")
        }
    }

    /// Una clave RSA de 2048 bits recién hecha, en PEM PKCS#1 («RSA PUBLIC KEY»), como la manda la app de Tricount.
    /// La privada no se usa ni se guarda.
    private static func clavePublica() -> String? {
        let atributos: [CFString: Any] = [kSecAttrKeyType: kSecAttrKeyTypeRSA, kSecAttrKeySizeInBits: 2048]
        guard let privada = SecKeyCreateRandomKey(atributos as CFDictionary, nil),
              let publica = SecKeyCopyPublicKey(privada),
              let der = SecKeyCopyExternalRepresentation(publica, nil) as Data? else { return nil }
        let b64 = der.base64EncodedString(options: [.lineLength64Characters, .endLineWithLineFeed])
        return "-----BEGIN RSA PUBLIC KEY-----\n\(b64)\n-----END RSA PUBLIC KEY-----\n"
    }
}
