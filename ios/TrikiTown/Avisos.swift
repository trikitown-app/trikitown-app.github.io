// Avisos del sistema en la app de iPhone (SPEC 3.12, docs/STACK.md sección 9).
// La página pide por el puente `avisos` el permiso y la dirección de este iPhone en el servicio de avisos de Apple,
// y ella la guarda en Supabase. Aquí no hay claves: la que firma los avisos vive solo en el servidor.
import UIKit
import UserNotifications
import WebKit

final class Avisos: NSObject, WKScriptMessageHandlerWithReply, UNUserNotificationCenterDelegate {
    static let comun = Avisos()

    /// La web, para decirle qué grupo abrir cuando se toca un aviso con la app ya abierta.
    weak var web: WKWebView?
    /// Grupo del aviso que abrió la app, hasta que la página lo pide.
    private var pendiente: String?
    private var ficha: String?
    private var esperan: [(String?) -> Void] = []

    private var centro: UNUserNotificationCenter { .current() }

    // MARK: Puente con la página

    func userContentController(_ c: WKUserContentController, didReceive mensaje: WKScriptMessage, replyHandler: @escaping (Any?, String?) -> Void) {
        guard mensaje.frameInfo.isMainFrame, mensaje.frameInfo.securityOrigin.protocol == VistaWeb.esquema,
              let que = (mensaje.body as? [String: Any])?["que"] as? String else {
            return replyHandler(nil, "no disponible")
        }
        switch que {
        case "estado":
            estado { replyHandler($0, nil) }
        case "permiso":
            // La ventana del sistema solo sale la primera vez; después devuelve lo que la persona decidió.
            centro.requestAuthorization(options: [.alert, .badge, .sound]) { _, _ in
                self.estado { replyHandler($0, nil) }
            }
        case "direccion":
            estado { permiso in
                guard permiso == "granted" else { return replyHandler(nil, nil) }
                self.direccion { replyHandler($0, nil) }
            }
        case "globo":
            centro.removeAllDeliveredNotifications()
            centro.setBadgeCount(0)
            replyHandler(true, nil)
        case "pendiente":
            let grupo = pendiente
            pendiente = nil
            replyHandler(grupo, nil)
        default:
            replyHandler(nil, "desconocido")
        }
    }

    /// 'default' (aún no se ha preguntado), 'granted' o 'denied', con las mismas palabras que usa la web.
    private func estado(_ fin: @escaping (String) -> Void) {
        centro.getNotificationSettings { ajustes in
            let texto: String
            switch ajustes.authorizationStatus {
            case .notDetermined: texto = "default"
            case .denied: texto = "denied"
            default: texto = "granted"
            }
            DispatchQueue.main.async { fin(texto) }
        }
    }

    // MARK: Dirección de este iPhone en el servicio de avisos de Apple

    private func direccion(_ fin: @escaping (String?) -> Void) {
        if let ficha { return fin(Self.direccion(de: ficha)) }
        esperan.append { fin($0.map(Self.direccion(de:))) }
        guard esperan.count == 1 else { return }
        UIApplication.shared.registerForRemoteNotifications()
        // Sin red, o en un simulador sin cuenta, Apple puede no contestar: no se deja a la página esperando.
        DispatchQueue.main.asyncAfter(deadline: .now() + 10) { self.entrega(nil) }
    }

    /// Las compilaciones de prueba hechas en el Mac usan el servicio de pruebas de Apple; TestFlight y la App Store, el real.
    private static func direccion(de ficha: String) -> String {
        #if DEBUG
        return "https://api.sandbox.push.apple.com/3/device/\(ficha)"
        #else
        return "https://api.push.apple.com/3/device/\(ficha)"
        #endif
    }

    func registrado(_ datos: Data) {
        ficha = datos.map { String(format: "%02x", $0) }.joined()
        entrega(ficha)
    }

    func entrega(_ ficha: String?) {
        let lista = esperan
        esperan = []
        lista.forEach { $0(ficha) }
    }

    // MARK: Avisos que llegan y avisos que se tocan

    /// Con la app abierta el aviso también se enseña, como en la web.
    func userNotificationCenter(_ c: UNUserNotificationCenter, willPresent aviso: UNNotification, withCompletionHandler fin: @escaping (UNNotificationPresentationOptions) -> Void) {
        fin([.banner, .list, .sound])
    }

    /// Tocar el aviso abre la app en ese grupo.
    func userNotificationCenter(_ c: UNUserNotificationCenter, didReceive respuesta: UNNotificationResponse, withCompletionHandler fin: @escaping () -> Void) {
        defer { fin() }
        // La página comprueba que el grupo existe; aquí solo se descarta lo que no tiene forma de identificador.
        guard let grupo = respuesta.notification.request.content.userInfo["grupo"] as? String,
              grupo.count <= 64, grupo.allSatisfy({ $0.isASCII && ($0.isLetter || $0.isNumber || $0 == "-") }) else { return }
        pendiente = grupo
        // Se avisa a la página, que pide el grupo por el puente; si la app acaba de arrancar, lo pedirá ella al cargar.
        DispatchQueue.main.async {
            self.web?.evaluateJavaScript("dispatchEvent(new Event('aviso-tocado'))", completionHandler: nil)
        }
    }
}

/// Lo que el sistema solo le dice al delegado de la app: la ficha del iPhone para los avisos.
final class DelegadoApp: NSObject, UIApplicationDelegate {
    func application(_ app: UIApplication, didFinishLaunchingWithOptions opciones: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        UNUserNotificationCenter.current().delegate = Avisos.comun
        return true
    }

    func application(_ app: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken ficha: Data) {
        Avisos.comun.registrado(ficha)
    }

    func application(_ app: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
        NSLog("TrikiTown avisos: %@", error.localizedDescription)
        Avisos.comun.entrega(nil)
    }
}
