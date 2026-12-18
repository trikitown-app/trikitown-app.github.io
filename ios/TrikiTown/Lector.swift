// Leer la foto de un ticket con el lector de textos de Apple (SPEC 3.30, docs/STACK.md sección 9).
// La página manda la foto por el puente `lector` y recibe cada texto con sus cuatro esquinas. Todo pasa en el teléfono:
// la foto no sale de él y no se guarda. Qué es cada línea lo decide la web (src/domain/ticket-lector.js).
import ImageIO
import Vision
import WebKit

final class Lector: NSObject, WKScriptMessageHandlerWithReply {
    /// Con más lado no acierta más y tarda más. La página ya la manda así; aquí se asegura.
    private static let ladoMaximo = 3000
    /// Lo más que se acepta en base64: una foto de 3000 px ocupa unos 3 MB.
    private static let bytesMaximos = 30_000_000

    func userContentController(_ c: WKUserContentController, didReceive mensaje: WKScriptMessage, replyHandler: @escaping (Any?, String?) -> Void) {
        guard mensaje.frameInfo.isMainFrame, mensaje.frameInfo.securityOrigin.protocol == VistaWeb.esquema,
              let cuerpo = mensaje.body as? [String: Any], let texto = cuerpo["foto"] as? String, texto.utf8.count <= Self.bytesMaximos else {
            return replyHandler(nil, "no disponible")
        }
        DispatchQueue.global(qos: .userInitiated).async {
            let leido = Data(base64Encoded: texto).flatMap { Self.lee($0) }
            DispatchQueue.main.async { replyHandler(leido, leido == nil ? "no se puede leer" : nil) }
        }
    }

    /// Los textos de la foto, en píxeles y con la y hacia abajo. Las esquinas son las del texto: si la foto está del revés, también ellas.
    private static func lee(_ datos: Data) -> [[String: Any]]? {
        let opciones: [CFString: Any] = [
            kCGImageSourceCreateThumbnailFromImageAlways: true,
            kCGImageSourceCreateThumbnailWithTransform: true,
            kCGImageSourceThumbnailMaxPixelSize: ladoMaximo,
        ]
        guard let origen = CGImageSourceCreateWithData(datos as CFData, nil),
              let imagen = CGImageSourceCreateThumbnailAtIndex(origen, 0, opciones as CFDictionary) else { return nil }

        let peticion = VNRecognizeTextRequest()
        peticion.recognitionLevel = .accurate
        peticion.recognitionLanguages = ["es-ES", "en-US"] // tickets en español o en inglés
        peticion.usesLanguageCorrection = false // «corrige» los nombres abreviados y los importes
        #if targetEnvironment(simulator)
        peticion.usesCPUOnly = true // el simulador no tiene el motor neuronal
        #endif
        do { try VNImageRequestHandler(cgImage: imagen).perform([peticion]) } catch { return nil }

        let ancho = Double(imagen.width), alto = Double(imagen.height)
        let punto = { (p: CGPoint) in [Double(p.x) * ancho, (1 - Double(p.y)) * alto] }
        return (peticion.results ?? []).compactMap { trozo in
            guard let texto = trozo.topCandidates(1).first?.string else { return nil }
            return ["t": texto, "tl": punto(trozo.topLeft), "tr": punto(trozo.topRight), "bl": punto(trozo.bottomLeft), "br": punto(trozo.bottomRight)]
        }
    }
}
