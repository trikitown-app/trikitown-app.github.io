// La web dentro de un WKWebView. Se sirve como trikitown://app/… para que los módulos ES,
// localStorage y la CSP ('self') funcionen igual que en GitHub Pages.
import SwiftUI
import WebKit

struct VistaWeb: UIViewRepresentable {
    static let esquema = "trikitown"
    static let inicio = URL(string: "trikitown://app/index.html")!

    func makeCoordinator() -> Coordinador { Coordinador() }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(ArchivosWeb(), forURLScheme: Self.esquema)
        config.websiteDataStore = .default() // localStorage y sesión de Supabase se conservan entre aperturas
        config.allowsInlineMediaPlayback = true
        config.userContentController.addScriptMessageHandler(Acceso(), contentWorld: .page, name: "acceso") // Apple y Google
        config.userContentController.addScriptMessageHandler(Avisos.comun, contentWorld: .page, name: "avisos") // avisos del sistema
        config.userContentController.addScriptMessageHandler(Lector(), contentWorld: .page, name: "lector") // leer la foto del ticket
        config.userContentController.addScriptMessageHandler(Tricount(), contentWorld: .page, name: "tricount") // traer un grupo de Tricount
        config.userContentController.add(context.coordinator, name: "vibra") // golpes hápticos que pide la web (app.js)
        config.userContentController.add(Widgets.comun, name: "widgets") // resumen para los widgets (Widgets.swift)
        // Los idiomas del iPhone, tal cual (src/lib/idioma.js). navigator.languages dentro de la app solo da
        // los idiomas que trae la app, y con un iPhone en alemán diría español: así la web elige como en Safari.
        let idiomas = (try? JSONSerialization.data(withJSONObject: Locale.preferredLanguages)).flatMap { String(data: $0, encoding: .utf8) } ?? "[]"
        config.userContentController.addUserScript(WKUserScript(source: "window.trikiIdiomasMovil = \(idiomas);", injectionTime: .atDocumentStart, forMainFrameOnly: true))

        config.userContentController.add(Actualizador.comun, name: "actualizaciones") // interruptor de Ajustes (SPEC 3.33)
        #if DEBUG
        // Solo al probar: los errores de la página salen en el registro del simulador.
        let consola = """
        addEventListener('error', e => webkit.messageHandlers.consola.postMessage('error: ' + e.message + ' ' + (e.filename || '') + ':' + (e.lineno || 0)));
        addEventListener('unhandledrejection', e => webkit.messageHandlers.consola.postMessage('promesa: ' + (e.reason && (e.reason.stack || e.reason.message) || e.reason)));
        const _e = console.error; console.error = (...a) => { webkit.messageHandlers.consola.postMessage('console.error: ' + a.join(' ')); _e(...a); };
        const _w = console.warn; console.warn = (...a) => { webkit.messageHandlers.consola.postMessage('console.warn: ' + a.join(' ')); _w(...a); };
        """
        config.userContentController.addUserScript(WKUserScript(source: consola, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        config.userContentController.add(context.coordinator, name: "consola")
        #endif

        let web = WKWebView(frame: .zero, configuration: config)
        web.navigationDelegate = context.coordinator
        web.uiDelegate = context.coordinator
        web.isOpaque = false
        web.backgroundColor = .clear
        web.scrollView.contentInsetAdjustmentBehavior = .never // la web ya usa env(safe-area-inset-*)
        web.scrollView.bounces = false
        web.allowsLinkPreview = false
        web.allowsBackForwardNavigationGestures = false // la app lleva su propio historial
        #if DEBUG
        web.isInspectable = true // Safari > Desarrollo, para depurar en el simulador
        #endif
        Avisos.comun.web = web
        Widgets.comun.web = web
        Actualizador.comun.web = web
        web.load(URLRequest(url: Self.inicio))
        return web
    }

    func updateUIView(_ web: WKWebView, context: Context) {}

    final class Coordinador: NSObject, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
        func userContentController(_ c: WKUserContentController, didReceive mensaje: WKScriptMessage) {
            if mensaje.name == "vibra" {
                // «fuerte»: la bola de nieve contra la pantalla. «suave»: el toque de guardar o deslizar.
                let golpe = UIImpactFeedbackGenerator(style: (mensaje.body as? String) == "fuerte" ? .heavy : .light)
                golpe.impactOccurred()
                return
            }
            NSLog("TrikiTown web: %@", String(describing: mensaje.body))
        }

        /// Lo que no es de la app (WhatsApp, la web, correo) se abre fuera, en su app o en Safari.
        func webView(_ web: WKWebView, decidePolicyFor accion: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            guard let url = accion.request.url else { return decisionHandler(.cancel) }
            if url.scheme == VistaWeb.esquema || url.scheme == "about" || url.scheme == "blob" || url.scheme == "data" {
                return decisionHandler(.allow)
            }
            if accion.targetFrame?.isMainFrame == false { return decisionHandler(.allow) } // marcos internos
            abreFuera(url)
            decisionHandler(.cancel)
        }

        /// window.open y enlaces con target="_blank".
        func webView(_ web: WKWebView, createWebViewWith config: WKWebViewConfiguration, for accion: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
            if let url = accion.request.url {
                if url.scheme == VistaWeb.esquema { web.load(accion.request) } else { abreFuera(url) }
            }
            return nil
        }

        /// Si el sistema cierra el proceso de la web (poca memoria), se vuelve a cargar.
        func webViewWebContentProcessDidTerminate(_ web: WKWebView) {
            Widgets.comun.recargando()
            web.reload()
        }

        /// Al cargar de nuevo la página, los toques en widgets esperan a que vuelva a estar lista.
        func webView(_ web: WKWebView, didStartProvisionalNavigation navegacion: WKNavigation!) {
            Widgets.comun.recargando()
        }

        private func abreFuera(_ url: URL) {
            guard ["http", "https", "mailto", "tel", "whatsapp", "sms"].contains(url.scheme?.lowercased() ?? "") else { return }
            UIApplication.shared.open(url)
        }
    }
}
