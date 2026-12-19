// La app se actualiza sola con la web publicada (SPEC 3.33, docs/STACK.md sección 9).
// Lee version.json de la web (versión, nivel nativo y huella SHA-256 de cada fichero), copia de la web actual los
// ficheros que no cambian, baja el resto, comprueba cada huella y deja la versión en Application Support/WebDescargada.
// Se usa en el siguiente arranque, o al volver a la app tras más de media hora fuera. Si una versión descargada no
// llega a arrancar dos veces seguidas (la web avisa con «listo» por el puente widgets), se descarta y se vuelve a la
// de dentro de la app. Con el interruptor de Ajustes apagado se queda la versión en uso y no se descarga nada.
import CryptoKit
import Foundation
import UIKit
import WebKit

final class Actualizador: NSObject, WKScriptMessageHandler {
    static let comun = Actualizador()
    /// Lo que esta app ofrece a la web. Súbelo cuando la web empiece a necesitar algo nuevo de este Swift:
    /// una web con un `nativo` mayor no se descarga en una app que no lo tiene.
    nonisolated static let nivelNativo = 1

    weak var web: WKWebView?
    /// Carpeta desde la que ArchivosWeb sirve la web ahora.
    private(set) var raiz: URL
    /// Versión de la web que se sirve ahora.
    private(set) var version: String

    private let paquete = Bundle.main.resourceURL!.appendingPathComponent("web", isDirectory: true).standardizedFileURL
    private let versionPaquete: String
    private let carpeta: URL
    private let ajustes = UserDefaults.standard
    private var buscando = false
    private var yaBuscado = false
    private var alFondo: Date?

    private enum K {
        static let activas = "act.activas", enUso = "act.enUso", lista = "act.lista"
        static let fallos = "act.fallos", descartadas = "act.descartadas", mirada = "act.mirada"
    }

    private static var base: URL {
        #if DEBUG
        // Solo al probar: SIMCTL_CHILD_TRIKI_WEB_ACTUALIZA=http://localhost:8771/ xcrun simctl launch …
        if let s = ProcessInfo.processInfo.environment["TRIKI_WEB_ACTUALIZA"], let u = URL(string: s) { return u }
        #endif
        return URL(string: "https://trikitown-app.github.io/")!
    }

    private var activas: Bool { ajustes.bool(forKey: K.activas) }
    private var descartadas: [String] { ajustes.stringArray(forKey: K.descartadas) ?? [] }

    override private init() {
        carpeta = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("WebDescargada", isDirectory: true).standardizedFileURL
        versionPaquete = Self.leeVersion(en: paquete) ?? "0.0.0"
        raiz = paquete
        version = versionPaquete
        super.init()
        ajustes.register(defaults: [K.activas: true])
        eligeAlArrancar()
        let avisos = NotificationCenter.default
        avisos.addObserver(self, selector: #selector(aFondo), name: UIApplication.didEnterBackgroundNotification, object: nil)
        avisos.addObserver(self, selector: #selector(aPrimerPlano), name: UIApplication.willEnterForegroundNotification, object: nil)
    }

    // MARK: Qué web se sirve

    private func eligeAlArrancar() {
        if let enUso = ajustes.string(forKey: K.enUso), ajustes.integer(forKey: K.fallos) >= 2 { descarta(enUso) }
        // Apagado: se queda la que estaba en uso, sin pasar a una descargada después.
        let candidata = activas ? ajustes.string(forKey: K.lista) : ajustes.string(forKey: K.enUso)
        if let v = candidata, usable(v) {
            usa(v)
        } else {
            ajustes.removeObject(forKey: K.enUso)
            ajustes.set(0, forKey: K.fallos)
        }
        limpia()
    }

    /// Descargada entera, no descartada y más nueva que la que trae la app.
    private func usable(_ v: String) -> Bool {
        !descartadas.contains(v) && Self.mayor(v, que: versionPaquete) && Self.leeVersion(en: carpeta.appendingPathComponent(v, isDirectory: true)) == v
    }

    private func usa(_ v: String) {
        let antes = ajustes.string(forKey: K.enUso)
        raiz = carpeta.appendingPathComponent(v, isDirectory: true).standardizedFileURL
        version = v
        ajustes.set(v, forKey: K.enUso)
        ajustes.set(antes == v ? ajustes.integer(forKey: K.fallos) + 1 : 1, forKey: K.fallos) // vuelve a 0 con «listo»
    }

    private func descarta(_ v: String) {
        NSLog("TrikiTown actualizar: la web %@ no arranca; se vuelve a la de la app", v)
        ajustes.set(descartadas + [v], forKey: K.descartadas)
        ajustes.removeObject(forKey: K.enUso)
        if ajustes.string(forKey: K.lista) == v { ajustes.removeObject(forKey: K.lista) }
        ajustes.set(0, forKey: K.fallos)
        try? FileManager.default.removeItem(at: carpeta.appendingPathComponent(v, isDirectory: true))
    }

    /// Borra versiones viejas y descargas a medias.
    private func limpia() {
        let quedan = Set([ajustes.string(forKey: K.enUso), ajustes.string(forKey: K.lista)].compactMap { $0 })
        let fm = FileManager.default
        for n in (try? fm.contentsOfDirectory(atPath: carpeta.path)) ?? [] where !quedan.contains(n) {
            try? fm.removeItem(at: carpeta.appendingPathComponent(n))
        }
    }

    // MARK: Avisos de la web y del sistema

    /// La web ha arrancado (Widgets.swift, { tipo: 'listo' }). La primera vez, mira si hay una versión nueva.
    func arrancoBien() {
        ajustes.set(0, forKey: K.fallos)
        if !yaBuscado { yaBuscado = true; busca() }
    }

    /// Puente `actualizaciones`: { activas: Bool } desde Ajustes.
    func userContentController(_ c: WKUserContentController, didReceive mensaje: WKScriptMessage) {
        guard mensaje.frameInfo.isMainFrame, mensaje.frameInfo.securityOrigin.protocol == VistaWeb.esquema,
              let cuerpo = mensaje.body as? [String: Any], let on = cuerpo["activas"] as? Bool else { return }
        let antes = activas
        ajustes.set(on, forKey: K.activas)
        if on && !antes { busca() }
    }

    @objc private func aFondo() { alFondo = Date() }

    @objc private func aPrimerPlano() {
        defer { alFondo = nil }
        let fuera = alFondo.map { Date().timeIntervalSince($0) } ?? 0
        if fuera > 30 * 60, activas, let l = ajustes.string(forKey: K.lista), l != version, Self.mayor(l, que: version), usable(l) {
            usa(l)
            web?.load(URLRequest(url: VistaWeb.inicio))
        }
        let mirada = ajustes.object(forKey: K.mirada) as? Date ?? .distantPast
        if Date().timeIntervalSince(mirada) > 6 * 3600 { busca() }
    }

    // MARK: Descarga

    private func busca() {
        guard activas, !buscando else { return }
        buscando = true
        ajustes.set(Date(), forKey: K.mirada)
        var minima = version
        if let l = ajustes.string(forKey: K.lista), Self.mayor(l, que: minima) { minima = l }
        let (base, carpeta, actual, fuera) = (Self.base, carpeta, raiz, descartadas)
        // La descarga va fuera del hilo principal; el resultado vuelve a él.
        Task { @MainActor [weak self] in
            let nueva = await Self.descarga(base: base, carpeta: carpeta, actual: actual, minima: minima, descartadas: fuera)
            self?.buscando = false
            if let nueva {
                NSLog("TrikiTown actualizar: web %@ descargada; se usará al volver a abrir la app", nueva)
                self?.ajustes.set(nueva, forKey: K.lista)
            }
        }
    }

    private struct Manifiesto: Decodable {
        let version: String
        let nativo: Int
        let ficheros: [String: String]
    }

    private struct Fallo: Error {}

    /// Baja y comprueba la versión publicada si es más nueva que `minima`. Devuelve su versión o nil.
    nonisolated private static func descarga(base: URL, carpeta: URL, actual: URL, minima: String, descartadas: [String]) async -> String? {
        let pide = URLRequest(url: base.appendingPathComponent("version.json"), cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 20)
        guard let respuesta = try? await URLSession.shared.data(for: pide), (respuesta.1 as? HTTPURLResponse)?.statusCode == 200,
              case let datos = respuesta.0, let m = try? JSONDecoder().decode(Manifiesto.self, from: datos),
              m.nativo <= nivelNativo, esVersion(m.version), mayor(m.version, que: minima), !descartadas.contains(m.version),
              m.ficheros["index.html"] != nil,
              m.ficheros.allSatisfy({ rutaValida($0.key) && $0.value.range(of: "^[0-9a-f]{64}$", options: .regularExpression) != nil })
        else { return nil }

        let fm = FileManager.default
        let parcial = carpeta.appendingPathComponent(m.version + ".parcial", isDirectory: true)
        let final = carpeta.appendingPathComponent(m.version, isDirectory: true)
        try? fm.removeItem(at: parcial)
        do {
            try fm.createDirectory(at: parcial, withIntermediateDirectories: true)
            var bajados = 0
            for (ruta, huella) in m.ficheros {
                let destino = parcial.appendingPathComponent(ruta)
                try fm.createDirectory(at: destino.deletingLastPathComponent(), withIntermediateDirectories: true)
                // Lo que no ha cambiado se copia de la web actual: casi nada sale a la red.
                if let local = try? Data(contentsOf: actual.appendingPathComponent(ruta)), huellaDe(local) == huella {
                    try local.write(to: destino)
                    continue
                }
                var partes = URLComponents(url: base.appendingPathComponent(ruta), resolvingAgainstBaseURL: false)!
                partes.queryItems = [URLQueryItem(name: "v", value: m.version)] // sin mezclar con copias viejas en caché
                let (d, r) = try await URLSession.shared.data(for: URLRequest(url: partes.url!, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 30))
                guard (r as? HTTPURLResponse)?.statusCode == 200, huellaDe(d) == huella else { throw Fallo() }
                try d.write(to: destino)
                bajados += 1
            }
            try datos.write(to: parcial.appendingPathComponent("version.json")) // marca que está entera
            try? fm.removeItem(at: final)
            try fm.moveItem(at: parcial, to: final)
            NSLog("TrikiTown actualizar: %d ficheros bajados, %d copiados", bajados, m.ficheros.count - bajados)
            return m.version
        } catch {
            try? fm.removeItem(at: parcial)
            return nil
        }
    }

    // MARK: Utilidades

    nonisolated private static func huellaDe(_ d: Data) -> String { SHA256.hash(data: d).map { String(format: "%02x", $0) }.joined() }

    /// Solo rutas relativas sencillas dentro de la web: nada de «..», barras al principio ni caracteres raros.
    nonisolated private static func rutaValida(_ r: String) -> Bool {
        guard r != "version.json", r.range(of: "^[A-Za-z0-9._-]+(/[A-Za-z0-9._-]+)*$", options: .regularExpression) != nil else { return false }
        return !r.split(separator: "/").contains { $0 == "." || $0 == ".." }
    }

    nonisolated private static func esVersion(_ v: String) -> Bool { v.range(of: "^[0-9]+\\.[0-9]+\\.[0-9]+$", options: .regularExpression) != nil }

    /// ¿Es `a` más nueva que `b`? (0.9.20 > 0.9.9)
    nonisolated static func mayor(_ a: String, que b: String) -> Bool {
        let x = a.split(separator: ".").map { Int($0) ?? 0 }, y = b.split(separator: ".").map { Int($0) ?? 0 }
        for i in 0..<max(x.count, y.count) {
            let p = i < x.count ? x[i] : 0, q = i < y.count ? y[i] : 0
            if p != q { return p > q }
        }
        return false
    }

    private static func leeVersion(en dir: URL) -> String? {
        guard let d = try? Data(contentsOf: dir.appendingPathComponent("version.json")),
              let j = try? JSONSerialization.jsonObject(with: d) as? [String: Any], let v = j["version"] as? String, esVersion(v)
        else { return nil }
        return v
    }
}
