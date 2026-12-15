// Importes y colores de los widgets. Dinero en español de España: 1.234,56 € (como src/domain/dinero.js).
import SwiftUI

enum Dinero {
    private static let espacio = "\u{00A0}" // no parte la línea entre la cifra y el símbolo

    /// Símbolo de la moneda del grupo; si no se conoce, su código.
    static func simbolo(_ moneda: String?) -> String {
        switch (moneda ?? "EUR").uppercased() {
        case "EUR": return "€"
        case "USD": return "$"
        case "GBP": return "£"
        case "JPY", "CNY": return "¥"
        case "INR": return "₹"
        case "MXN", "ARS", "COP", "CLP": return "$"
        case "BRL": return "R$"
        case let c: return c
        }
    }

    private static func miles(_ n: Int) -> String {
        let d = String(n)
        var r = ""
        for (i, c) in d.enumerated() {
            if i > 0 && (d.count - i) % 3 == 0 { r.append(".") }
            r.append(c)
        }
        return r
    }

    /// 123456 → "1.234,56 €". Siempre en positivo.
    static func formato(_ centimos: Int, _ moneda: String?) -> String {
        let n = abs(centimos)
        return "\(miles(n / 100)),\(String(format: "%02d", n % 100))\(espacio)\(simbolo(moneda))"
    }

    /// Con signo delante: "+5,00 €", "−5,00 €", "0,00 €".
    static func conSigno(_ centimos: Int, _ moneda: String?) -> String {
        (centimos > 0 ? "+" : centimos < 0 ? "−" : "") + formato(centimos, moneda)
    }

    /// Corto, para el widget redondo: "+42 €", "−1,2 mil €" (sin céntimos).
    static func corto(_ centimos: Int, _ moneda: String?, signo: Bool = true) -> String {
        let s = signo ? (centimos > 0 ? "+" : centimos < 0 ? "−" : "") : ""
        let unidades = abs(centimos) / 100
        let cifra: String
        if unidades >= 10_000 { cifra = "\(unidades / 1000) mil" }
        else if unidades >= 1000 { cifra = "\(unidades / 1000),\(unidades % 1000 / 100) mil" }
        else { cifra = String(unidades) }
        return "\(s)\(cifra)\(espacio)\(simbolo(moneda))"
    }
}

/// «Actualizado hace 5 min». Los widgets enseñan lo último que vio la app y cuándo.
enum Hace {
    static func texto(_ fecha: Date?, ahora: Date) -> String {
        guard let fecha else { return "" }
        let s = max(0, ahora.timeIntervalSince(fecha))
        if s < 60 { return "Actualizado ahora" }
        let f = RelativeDateTimeFormatter()
        f.locale = Locale(identifier: "es_ES")
        f.unitsStyle = .short
        f.dateTimeStyle = .numeric
        return "Actualizado \(f.localizedString(for: fecha, relativeTo: ahora))"
    }
}

/// Colores de la marca, de web/src/styles/tokens.css (tema oscuro).
enum Marca {
    static let fondo = Color(red: 0x0B / 255, green: 0x0C / 255, blue: 0x0F / 255) // --bg
    static let tarjeta = Color(red: 0x15 / 255, green: 0x17 / 255, blue: 0x1C / 255) // --card
    static let texto = Color(red: 0xF2 / 255, green: 0xF1 / 255, blue: 0xEC / 255) // --tx
    static let apagado = Color(red: 0x8E / 255, green: 0x94 / 255, blue: 0xA0 / 255) // --mut
    static let morado = Color(red: 0x8C / 255, green: 0x9E / 255, blue: 0xFF / 255) // --acc-fill
    static let sobreRelleno = Color(red: 0x0B / 255, green: 0x0C / 255, blue: 0x0F / 255) // --tx-on-fill
    static let aFavor = Color(red: 0x5F / 255, green: 0xD4 / 255, blue: 0xA8 / 255) // --pos
    static let enContra = Color(red: 0xFF / 255, green: 0x6E / 255, blue: 0x6E / 255) // --neg

    /// --av-1 … --av-7, para la inicial del grupo.
    static let avatares: [Color] = [
        Color(red: 0x6E / 255, green: 0x8B / 255, blue: 0xFF / 255),
        Color(red: 0xF2 / 255, green: 0xB2 / 255, blue: 0x79 / 255),
        Color(red: 0x5C / 255, green: 0xC8 / 255, blue: 0xE0 / 255),
        Color(red: 0xC5 / 255, green: 0x9B / 255, blue: 0xFF / 255),
        Color(red: 0x8F / 255, green: 0xD6 / 255, blue: 0x94 / 255),
        Color(red: 0xFF / 255, green: 0x8F / 255, blue: 0xB1 / 255),
        Color(red: 0xFF / 255, green: 0xD9 / 255, blue: 0x8A / 255),
    ]

    static func saldo(_ c: Int) -> Color { c > 0 ? aFavor : c < 0 ? enContra : texto }
    static func avatar(_ n: Int?) -> Color { avatares[((n ?? 1) - 1 + 7) % 7] }
}
