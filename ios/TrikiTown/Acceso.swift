// Entrar con Apple y con Google desde la app (SPEC 3.18, docs/STACK.md sección 9).
// La página pide el acceso por el puente `acceso` y recibe el comprobante firmado; ella se lo entrega a Supabase.
// Aquí no hay secretos: el identificador del cliente de Google es público y no se guarda nada.
import AuthenticationServices
import CryptoKit
import UIKit
import WebKit

final class Acceso: NSObject, WKScriptMessageHandlerWithReply, ASAuthorizationControllerDelegate,
    ASAuthorizationControllerPresentationContextProviding, ASWebAuthenticationPresentationContextProviding {
    /// Credencial de tipo iOS del proyecto TrikiTown en Google Cloud, para `app.trikitown`.
    static let clienteGoogle = "275260788645-238soktdder54dc0pvq5jsmi8v6km95g.apps.googleusercontent.com"

    private var responde: ((Any?, String?) -> Void)?
    private var nonce = ""
    private var sesion: ASWebAuthenticationSession?

    func userContentController(_ c: WKUserContentController, didReceive mensaje: WKScriptMessage, replyHandler: @escaping (Any?, String?) -> Void) {
        // Solo la página de la app, y un acceso cada vez.
        guard mensaje.frameInfo.isMainFrame, mensaje.frameInfo.securityOrigin.protocol == VistaWeb.esquema,
              let proveedor = (mensaje.body as? [String: Any])?["proveedor"] as? String, responde == nil else {
            return replyHandler(nil, "no disponible")
        }
        responde = replyHandler
        // Número de un solo uso: al proveedor va su resumen y a Supabase el original, que comprueba que casan.
        nonce = Self.aleatorio(32)
        switch proveedor {
        case "apple": apple()
        case "google": google()
        default: termina(error: "proveedor desconocido")
        }
    }

    // MARK: Apple

    private func apple() {
        let peticion = ASAuthorizationAppleIDProvider().createRequest()
        peticion.requestedScopes = [.fullName, .email]
        peticion.nonce = Self.resumen(nonce)
        let control = ASAuthorizationController(authorizationRequests: [peticion])
        control.delegate = self
        control.presentationContextProvider = self
        control.performRequests()
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization autorizacion: ASAuthorization) {
        guard let credencial = autorizacion.credential as? ASAuthorizationAppleIDCredential,
              let datos = credencial.identityToken, let token = String(data: datos, encoding: .utf8) else {
            return termina(error: "Apple no ha dado el comprobante")
        }
        // El nombre solo llega la primera vez que la persona entra con Apple.
        let nombre = credencial.fullName.map { PersonNameComponentsFormatter.localizedString(from: $0, style: .default) } ?? ""
        // El código de un solo uso sirve al servidor para poder retirar el permiso de Apple si se borra la cuenta.
        let codigo = credencial.authorizationCode.flatMap { String(data: $0, encoding: .utf8) } ?? ""
        termina(["token": token, "nonce": nonce, "nombre": nombre, "codigo": codigo])
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        // Cancelar, o no tener cuenta de Apple en el iPhone (el sistema ya lo explica con su propio aviso), no es un fallo.
        if let codigo = (error as? ASAuthorizationError)?.code, [.canceled, .unknown, .notHandled].contains(codigo) { return termina(["cancelado": true]) }
        termina(error: "Apple: \(error.localizedDescription)")
    }

    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor { ventana }

    // MARK: Google

    /// Ventana de acceso del sistema contra Google, con PKCE. Enseña accounts.google.com, no Supabase.
    private func google() {
        let vuelta = Self.clienteGoogle.split(separator: ".").reversed().joined(separator: ".") // com.googleusercontent.apps.…
        let direccionVuelta = "\(vuelta):/oauth2redirect"
        let verificador = Self.aleatorio(48)
        let estado = Self.aleatorio(16)
        var partes = URLComponents(string: "https://accounts.google.com/o/oauth2/v2/auth")!
        partes.queryItems = [
            URLQueryItem(name: "client_id", value: Self.clienteGoogle),
            URLQueryItem(name: "redirect_uri", value: direccionVuelta),
            URLQueryItem(name: "response_type", value: "code"),
            URLQueryItem(name: "scope", value: "openid email profile"),
            URLQueryItem(name: "code_challenge", value: Self.base64url(Data(SHA256.hash(data: Data(verificador.utf8))))),
            URLQueryItem(name: "code_challenge_method", value: "S256"),
            URLQueryItem(name: "nonce", value: Self.resumen(nonce)),
            URLQueryItem(name: "state", value: estado),
        ]
        let sesion = ASWebAuthenticationSession(url: partes.url!, callbackURLScheme: vuelta) { [weak self] url, error in
            guard let self else { return }
            self.sesion = nil
            if (error as? ASWebAuthenticationSessionError)?.code == .canceledLogin { return self.termina(["cancelado": true]) }
            let consulta = url.flatMap { URLComponents(url: $0, resolvingAgainstBaseURL: false)?.queryItems } ?? []
            let valor = { (nombre: String) in consulta.first { $0.name == nombre }?.value }
            guard error == nil, valor("state") == estado, let codigo = valor("code") else {
                return self.termina(error: "Google no ha dado el acceso")
            }
            self.cambiaCodigo(codigo, verificador: verificador, direccionVuelta: direccionVuelta)
        }
        sesion.presentationContextProvider = self
        self.sesion = sesion
        if !sesion.start() { termina(error: "No se ha podido abrir Google") }
    }

    /// Cambia el código de un solo uso por el comprobante. Los clientes de tipo iOS no llevan secreto.
    private func cambiaCodigo(_ codigo: String, verificador: String, direccionVuelta: String) {
        var peticion = URLRequest(url: URL(string: "https://oauth2.googleapis.com/token")!)
        peticion.httpMethod = "POST"
        peticion.setValue("application/x-www-form-urlencoded", forHTTPHeaderField: "Content-Type")
        var cuerpo = URLComponents()
        cuerpo.queryItems = [
            URLQueryItem(name: "client_id", value: Self.clienteGoogle),
            URLQueryItem(name: "code", value: codigo),
            URLQueryItem(name: "code_verifier", value: verificador),
            URLQueryItem(name: "grant_type", value: "authorization_code"),
            URLQueryItem(name: "redirect_uri", value: direccionVuelta),
        ]
        peticion.httpBody = cuerpo.percentEncodedQuery?.data(using: .utf8)
        URLSession.shared.dataTask(with: peticion) { [weak self] datos, _, _ in
            let json = datos.flatMap { try? JSONSerialization.jsonObject(with: $0) } as? [String: Any]
            DispatchQueue.main.async {
                guard let self else { return }
                guard let token = json?["id_token"] as? String else { return self.termina(error: "Google no ha dado el comprobante") }
                self.termina(["token": token, "nonce": self.nonce, "acceso": json?["access_token"] as? String ?? ""])
            }
        }.resume()
    }

    func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor { ventana }

    // MARK: Común

    private func termina(_ respuesta: [String: Any]? = nil, error: String? = nil) {
        let responde = self.responde
        self.responde = nil
        nonce = ""
        responde?(respuesta, error)
    }

    private var ventana: ASPresentationAnchor {
        UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.flatMap(\.windows).first { $0.isKeyWindow } ?? ASPresentationAnchor()
    }

    private static func aleatorio(_ bytes: Int) -> String {
        var datos = Data(count: bytes)
        _ = datos.withUnsafeMutableBytes { SecRandomCopyBytes(kSecRandomDefault, bytes, $0.baseAddress!) }
        return base64url(datos)
    }

    private static func base64url(_ datos: Data) -> String {
        datos.base64EncodedString().replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
    }

    private static func resumen(_ texto: String) -> String {
        SHA256.hash(data: Data(texto.utf8)).map { String(format: "%02x", $0) }.joined()
    }
}
