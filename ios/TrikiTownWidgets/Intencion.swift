// Qué Triki enseña cada widget: se elige al editarlo (mantener pulsado → Editar widget). Por defecto, el último usado.
import AppIntents
import WidgetKit

struct GrupoEntidad: AppEntity {
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Triki"
    static var defaultQuery = GruposConsulta()

    var id: String
    var nombre: String
    var icono: String

    var displayRepresentation: DisplayRepresentation { DisplayRepresentation(title: "\(icono) \(nombre)") }

    init(_ g: GrupoWidget) {
        id = g.id
        nombre = g.nombre
        icono = g.icono
    }
}

struct GruposConsulta: EntityQuery {
    private var todos: [GrupoEntidad] { (Datos.lee()?.grupos ?? []).map(GrupoEntidad.init) }

    func entities(for ids: [GrupoEntidad.ID]) async throws -> [GrupoEntidad] { todos.filter { ids.contains($0.id) } }

    func suggestedEntities() async throws -> [GrupoEntidad] { todos }

    func defaultResult() async -> GrupoEntidad? {
        guard let r = Datos.lee(), let g = Datos.grupo(nil, en: r) else { return nil }
        return GrupoEntidad(g)
    }
}

struct ElegirGrupo: WidgetConfigurationIntent {
    static var title: LocalizedStringResource = "Elegir Triki"
    static var description = IntentDescription("Elige qué Triki enseña el widget.")

    @Parameter(title: "Triki")
    var grupo: GrupoEntidad?
}
