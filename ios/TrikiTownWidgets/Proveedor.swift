// Línea de tiempo de los widgets. Sin red: leen el resumen guardado y se repintan cada 15 minutos
// para que «Actualizado hace…» avance. La app les pide repintarse cada vez que la web manda un resumen nuevo.
import WidgetKit

struct Entrada: TimelineEntry {
    let date: Date
    /// Grupo que enseña el widget; nil si aún no hay datos.
    let grupo: GrupoWidget?
    let actualizado: Date?

    static var ejemplo: Entrada { Entrada(date: .now, grupo: Datos.ejemplo, actualizado: .now) }
}

struct Proveedor: AppIntentTimelineProvider {
    func placeholder(in context: Context) -> Entrada { .ejemplo }

    func snapshot(for config: ElegirGrupo, in context: Context) async -> Entrada {
        let e = entrada(config, ahora: .now)
        // En la galería de widgets, sin datos todavía, se ve un ejemplo en vez del aviso.
        return context.isPreview && e.grupo == nil ? .ejemplo : e
    }

    func timeline(for config: ElegirGrupo, in context: Context) async -> Timeline<Entrada> {
        let ahora = Date.now
        let entradas = (0..<16).map { entrada(config, ahora: ahora.addingTimeInterval(Double($0) * 15 * 60)) }
        return Timeline(entries: entradas, policy: .atEnd)
    }

    private func entrada(_ config: ElegirGrupo, ahora: Date) -> Entrada {
        guard let r = Datos.lee() else { return Entrada(date: ahora, grupo: nil, actualizado: nil) }
        return Entrada(date: ahora, grupo: Datos.grupo(config.grupo?.id, en: r), actualizado: r.fecha)
    }
}
