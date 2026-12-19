// Idioma de los widgets: el mismo que la app (src/lib/idioma.js). Español o inglés.
// La app lo deja en el resumen (también si se eligió en Ajustes); sin resumen, se mira el iPhone como hace la web:
// el primer idioma que tengamos y, si el iPhone está en otro (alemán, francés…), inglés.
import Foundation

enum Idioma {
    static var ingles: Bool {
        if let i = Datos.lee()?.idioma { return i == "en" }
        for c in Locale.preferredLanguages {
            switch c.prefix(2).lowercased() {
            case "es", "ca", "gl", "eu": return false // las otras lenguas de España, en español
            case "en": return true
            default: continue
            }
        }
        return true
    }
}

/// El texto en el idioma de los widgets: L("Tu saldo", "Your balance").
func L(_ es: String, _ en: String) -> String { Idioma.ingles ? en : es }
