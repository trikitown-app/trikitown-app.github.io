// Sirve los ficheros de la web: los copiados dentro de la app (carpeta web/ del paquete) o, si hay, la versión
// descargada que elige el Actualizador (SPEC 3.33).
import Foundation
import UniformTypeIdentifiers
import WebKit

final class ArchivosWeb: NSObject, WKURLSchemeHandler {

    func webView(_ web: WKWebView, start tarea: WKURLSchemeTask) {
        guard let url = tarea.request.url else { return }
        let raiz = Actualizador.comun.raiz
        var ruta = url.path // sin la consulta: ?v=0.7.25 o ?g=código no forman parte del fichero
        if ruta.isEmpty || ruta.hasSuffix("/") { ruta += "index.html" }
        let archivo = raiz.appendingPathComponent(String(ruta.drop(while: { $0 == "/" }))).standardizedFileURL

        // Nada fuera de la carpeta web/ (por si alguien escribe ../ en la dirección).
        guard archivo.path.hasPrefix(raiz.path + "/"), let datos = try? Data(contentsOf: archivo) else {
            responde(tarea, url, 404, "text/plain", Data("No encontrado".utf8))
            return
        }
        responde(tarea, url, 200, tipo(de: archivo), datos)
    }

    func webView(_ web: WKWebView, stop tarea: WKURLSchemeTask) {}

    private func responde(_ tarea: WKURLSchemeTask, _ url: URL, _ codigo: Int, _ tipo: String, _ datos: Data) {
        let cabeceras = ["Content-Type": tipo, "Content-Length": String(datos.count), "Cache-Control": "no-cache"]
        tarea.didReceive(HTTPURLResponse(url: url, statusCode: codigo, httpVersion: "HTTP/1.1", headerFields: cabeceras)!)
        tarea.didReceive(datos)
        tarea.didFinish()
    }

    private func tipo(de archivo: URL) -> String {
        switch archivo.pathExtension.lowercased() {
        case "html": return "text/html; charset=utf-8"
        case "js", "mjs": return "text/javascript; charset=utf-8"
        case "css": return "text/css; charset=utf-8"
        case "json", "webmanifest": return "application/json"
        case "svg": return "image/svg+xml"
        case "woff2": return "font/woff2"
        default: return UTType(filenameExtension: archivo.pathExtension)?.preferredMIMEType ?? "application/octet-stream"
        }
    }
}
