// Lo que pintan los widgets: el resumen que deja la app en el espacio compartido (TrikiTown/Widgets.swift),
// hecho por la web en src/domain/widgets.js. Los widgets no van a internet.
import Foundation

struct Resumen: Codable {
    var version: Int?
    var idioma: String?
    var actualizado: String
    var ultimo: String?
    var grupos: [GrupoWidget]

    /// Fecha de `actualizado` (ISO con milésimas, como `toISOString` de JavaScript).
    var fecha: Date? {
        let f = ISO8601DateFormatter()
        f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        if let d = f.date(from: actualizado) { return d }
        f.formatOptions = [.withInternetDateTime]
        return f.date(from: actualizado)
    }
}

struct GrupoWidget: Codable, Hashable {
    struct Deudor: Codable, Hashable {
        var nombre: String
        var centimos: Int
    }

    struct Deuda: Codable, Hashable {
        var a: String
        var centimos: Int
    }

    var id: String
    var nombre: String
    var icono: String
    var color: Int?
    var moneda: String?
    var saldo: Int
    var teDeben: [Deudor]
    var debes: Deuda?
}

enum Datos {
    static let grupoApp = "group.app.trikitown" // el mismo en TrikiTown/Widgets.swift y en los entitlements
    static let clave = "resumen"

    static func lee() -> Resumen? {
        guard let texto = UserDefaults(suiteName: grupoApp)?.string(forKey: clave),
              let datos = texto.data(using: .utf8)
        else { return nil }
        return try? JSONDecoder().decode(Resumen.self, from: datos)
    }

    /// El grupo de un widget: el elegido al editarlo; si ya no está (archivado, eliminado), el último usado; si no, el primero.
    static func grupo(_ id: String?, en r: Resumen) -> GrupoWidget? {
        if let id, let g = r.grupos.first(where: { $0.id == id }) { return g }
        if let u = r.ultimo, let g = r.grupos.first(where: { $0.id == u }) { return g }
        return r.grupos.first
    }

    /// Enlace que abre la app: trikitown-widget://abre?grupo=<id>&accion=grupo|gasto|saldos (TrikiTown/Widgets.swift).
    static func enlace(_ g: GrupoWidget?, _ accion: String) -> URL {
        var c = URLComponents()
        c.scheme = "trikitown-widget"
        c.host = "abre"
        if let g { c.queryItems = [URLQueryItem(name: "grupo", value: g.id), URLQueryItem(name: "accion", value: accion)] }
        return c.url ?? URL(string: "trikitown-widget://abre")!
    }

    /// Ejemplo para la galería de widgets cuando aún no hay datos.
    static var ejemplo: GrupoWidget { GrupoWidget(
        id: "ejemplo", nombre: L("Viaje a Lisboa", "Lisbon trip"), icono: "🏖️", color: 1, moneda: "EUR", saldo: 4250,
        teDeben: [.init(nombre: "Ana", centimos: 2400), .init(nombre: "Marcos", centimos: 1250), .init(nombre: "Lucía", centimos: 600)],
        debes: nil
    ) }
}
