// Widgets de iPhone (SPEC 3.23): «Tu saldo», «Apuntar gasto» y «Te deben», en la pantalla de inicio (pequeño)
// y en la de bloqueo (redondo y rectangular). Con el iPhone bloqueado las cantidades se ocultan (privacySensitive).
import SwiftUI
import WidgetKit

@main
struct TrikiTownWidgets: WidgetBundle {
    var body: some Widget {
        TuSaldo()
        ApuntarGasto()
        TeDeben()
    }
}

private let familias: [WidgetFamily] = [.systemSmall, .accessoryCircular, .accessoryRectangular]

struct TuSaldo: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "TuSaldo", intent: ElegirGrupo.self, provider: Proveedor()) { e in
            VistaSaldo(e: e).fondoMarca().widgetURL(Datos.enlace(e.grupo, "grupo"))
        }
        .configurationDisplayName("Tu saldo")
        .description("Tu saldo en un Triki y cuántos te deben.")
        .supportedFamilies(familias)
    }
}

struct ApuntarGasto: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "ApuntarGasto", intent: ElegirGrupo.self, provider: Proveedor()) { e in
            VistaApuntar(e: e).fondoMarca().widgetURL(Datos.enlace(e.grupo, "gasto"))
        }
        .configurationDisplayName("Apuntar gasto")
        .description("Abre Nuevo gasto en un Triki.")
        .supportedFamilies(familias)
    }
}

struct TeDeben: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "TeDeben", intent: ElegirGrupo.self, provider: Proveedor()) { e in
            VistaTeDeben(e: e).fondoMarca().widgetURL(Datos.enlace(e.grupo, "saldos"))
        }
        .configurationDisplayName("Te deben")
        .description("Quién te debe en un Triki, y cuánto.")
        .supportedFamilies(familias)
    }
}

// MARK: - Piezas comunes

private extension View {
    /// Fondo oscuro de la marca (--bg). En la pantalla de bloqueo el sistema lo quita.
    func fondoMarca() -> some View {
        containerBackground(for: .widget) { Marca.fondo }
    }
}

/// Icono (emoji o inicial) y nombre del grupo.
private struct Cabecera: View {
    let g: GrupoWidget

    var body: some View {
        HStack(spacing: 6) {
            Icono(g: g, lado: 22)
            Text(g.nombre)
                .font(.system(size: 13, weight: .semibold))
                .foregroundStyle(Marca.texto)
                .lineLimit(1)
        }
    }
}

private struct Icono: View {
    let g: GrupoWidget
    let lado: CGFloat

    private var esLetra: Bool { g.icono.count == 1 && g.icono.unicodeScalars.allSatisfy { $0.isASCII } }

    var body: some View {
        Text(g.icono)
            .font(.system(size: lado * (esLetra ? 0.55 : 0.62), weight: .bold))
            .foregroundStyle(Marca.sobreRelleno)
            .frame(width: lado, height: lado)
            .background(esLetra ? Marca.avatar(g.color) : Marca.tarjeta, in: RoundedRectangle(cornerRadius: lado * 0.3, style: .continuous))
    }
}

/// Sin datos todavía.
private struct SinDatos: View {
    @Environment(\.widgetFamily) private var familia

    var body: some View {
        switch familia {
        case .accessoryCircular:
            ZStack {
                AccessoryWidgetBackground()
                Text("TK").font(.system(size: 16, weight: .bold))
            }
        case .accessoryRectangular:
            Text("Abre TrikiTown para ver tus Trikis")
                .font(.system(size: 13, weight: .medium))
                .frame(maxWidth: .infinity, alignment: .leading)
        default:
            VStack(alignment: .leading, spacing: 6) {
                Text("Triki").foregroundStyle(Marca.texto) + Text("Town").foregroundStyle(Marca.morado)
                Spacer()
                Text("Abre TrikiTown para ver tus Trikis")
                    .font(.system(size: 14, weight: .medium))
                    .foregroundStyle(Marca.apagado)
            }
            .font(.system(size: 15, weight: .bold))
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        }
    }
}

private struct Actualizado: View {
    let e: Entrada

    var body: some View {
        Text(Hace.texto(e.actualizado, ahora: e.date))
            .font(.system(size: 10, weight: .medium))
            .foregroundStyle(Marca.apagado)
            .lineLimit(1)
            .minimumScaleFactor(0.8)
    }
}

// MARK: - Tu saldo

struct VistaSaldo: View {
    let e: Entrada
    @Environment(\.widgetFamily) private var familia

    var body: some View {
        if let g = e.grupo {
            switch familia {
            case .accessoryCircular:
                ZStack {
                    AccessoryWidgetBackground()
                    VStack(spacing: 0) {
                        Text(g.icono).font(.system(size: 13))
                        Text(Dinero.corto(g.saldo, g.moneda))
                            .font(.system(size: 12, weight: .bold))
                            .minimumScaleFactor(0.6)
                            .lineLimit(1)
                            .privacySensitive()
                    }
                    .padding(.horizontal, 4)
                }
            case .accessoryRectangular:
                VStack(alignment: .leading, spacing: 0) {
                    Text("\(g.icono) \(g.nombre)").font(.system(size: 13, weight: .semibold)).lineLimit(1).widgetAccentable()
                    Text(Dinero.conSigno(g.saldo, g.moneda))
                        .font(.system(size: 20, weight: .bold))
                        .minimumScaleFactor(0.6)
                        .lineLimit(1)
                        .privacySensitive()
                    Text(Hace.texto(e.actualizado, ahora: e.date)).font(.system(size: 11)).lineLimit(1)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            default:
                VStack(alignment: .leading, spacing: 2) {
                    Cabecera(g: g)
                    Spacer(minLength: 4)
                    Text("Tu saldo").font(.system(size: 11, weight: .medium)).foregroundStyle(Marca.apagado)
                    Text(Dinero.conSigno(g.saldo, g.moneda))
                        .font(.system(size: 26, weight: .bold, design: .rounded))
                        .foregroundStyle(Marca.saldo(g.saldo))
                        .minimumScaleFactor(0.5)
                        .lineLimit(1)
                        .privacySensitive()
                    Text(resumen(g))
                        .font(.system(size: 11, weight: .medium))
                        .foregroundStyle(Marca.texto.opacity(0.8))
                        .lineLimit(1)
                        .minimumScaleFactor(0.8)
                    Spacer(minLength: 4)
                    Actualizado(e: e)
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
            }
        } else {
            SinDatos()
        }
    }

    private func resumen(_ g: GrupoWidget) -> String {
        let n = g.teDeben.count
        if n > 0 { return n == 1 ? "Te debe 1 persona" : "Te deben \(n) personas" }
        if let d = g.debes { return "Debes a \(d.a)" }
        return "Estáis en paz"
    }
}

// MARK: - Apuntar gasto

struct VistaApuntar: View {
    let e: Entrada
    @Environment(\.widgetFamily) private var familia

    var body: some View {
        if let g = e.grupo {
            switch familia {
            case .accessoryCircular:
                ZStack {
                    AccessoryWidgetBackground()
                    Image(systemName: "plus").font(.system(size: 24, weight: .bold)).widgetAccentable()
                }
                .accessibilityLabel("Apuntar gasto en \(g.nombre)")
            case .accessoryRectangular:
                HStack(spacing: 8) {
                    Image(systemName: "plus.circle.fill").font(.system(size: 28)).widgetAccentable()
                    VStack(alignment: .leading, spacing: 0) {
                        Text("Apuntar gasto").font(.system(size: 14, weight: .semibold))
                        Text("\(g.icono) \(g.nombre)").font(.system(size: 12)).lineLimit(1)
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            default:
                VStack(spacing: 8) {
                    Spacer(minLength: 0)
                    Image(systemName: "plus")
                        .font(.system(size: 40, weight: .bold))
                        .foregroundStyle(Marca.sobreRelleno)
                        .frame(width: 72, height: 72)
                        .background(Marca.morado, in: Circle())
                        .accessibilityLabel("Apuntar gasto")
                    Spacer(minLength: 0)
                    Text("\(g.icono) \(g.nombre)")
                        .font(.system(size: 13, weight: .semibold))
                        .foregroundStyle(Marca.texto)
                        .lineLimit(1)
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
            }
        } else {
            SinDatos()
        }
    }
}

// MARK: - Te deben

struct VistaTeDeben: View {
    let e: Entrada
    @Environment(\.widgetFamily) private var familia

    var body: some View {
        if let g = e.grupo {
            switch familia {
            case .accessoryCircular: redondo(g)
            case .accessoryRectangular: rectangular(g)
            default: pequeno(g)
            }
        } else {
            SinDatos()
        }
    }

    private func redondo(_ g: GrupoWidget) -> some View {
        let total = g.teDeben.reduce(0) { $0 + $1.centimos }
        return ZStack {
            AccessoryWidgetBackground()
            VStack(spacing: 0) {
                if total > 0 {
                    Image(systemName: "arrow.down.left").font(.system(size: 11, weight: .bold))
                    Text(Dinero.corto(total, g.moneda, signo: false)).font(.system(size: 12, weight: .bold)).privacySensitive()
                } else if let d = g.debes {
                    Image(systemName: "arrow.up.right").font(.system(size: 11, weight: .bold))
                    Text(Dinero.corto(d.centimos, g.moneda, signo: false)).font(.system(size: 12, weight: .bold)).privacySensitive()
                } else {
                    Image(systemName: "checkmark").font(.system(size: 18, weight: .bold))
                }
            }
            .minimumScaleFactor(0.6)
            .lineLimit(1)
            .padding(.horizontal, 4)
        }
    }

    private func rectangular(_ g: GrupoWidget) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            if !g.teDeben.isEmpty {
                Text("Te deben · \(g.nombre)").font(.system(size: 12, weight: .semibold)).lineLimit(1).widgetAccentable()
                ForEach(g.teDeben.prefix(2), id: \.self) { d in
                    HStack {
                        Text(d.nombre).lineLimit(1)
                        Spacer(minLength: 4)
                        Text(Dinero.formato(d.centimos, g.moneda)).privacySensitive()
                    }
                    .font(.system(size: 13, weight: .medium))
                }
            } else if let d = g.debes {
                Text(g.nombre).font(.system(size: 12, weight: .semibold)).lineLimit(1).widgetAccentable()
                Text("Debes \(Dinero.formato(d.centimos, g.moneda))").font(.system(size: 15, weight: .bold)).privacySensitive()
                Text("a \(d.a)").font(.system(size: 13)).lineLimit(1)
            } else {
                Text(g.nombre).font(.system(size: 12, weight: .semibold)).lineLimit(1).widgetAccentable()
                Text("Estáis en paz").font(.system(size: 15, weight: .bold))
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private func pequeno(_ g: GrupoWidget) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Cabecera(g: g)
            Spacer(minLength: 2)
            if !g.teDeben.isEmpty {
                Text("Te deben").font(.system(size: 11, weight: .medium)).foregroundStyle(Marca.apagado)
                ForEach(g.teDeben.prefix(3), id: \.self) { d in
                    HStack(spacing: 4) {
                        Text(d.nombre).foregroundStyle(Marca.texto).lineLimit(1)
                        Spacer(minLength: 2)
                        Text(Dinero.formato(d.centimos, g.moneda))
                            .foregroundStyle(Marca.aFavor)
                            .lineLimit(1)
                            .privacySensitive()
                    }
                    .font(.system(size: 12, weight: .semibold))
                    .minimumScaleFactor(0.7)
                }
            } else if let d = g.debes {
                Text("Debes").font(.system(size: 11, weight: .medium)).foregroundStyle(Marca.apagado)
                Text(Dinero.formato(d.centimos, g.moneda))
                    .font(.system(size: 24, weight: .bold, design: .rounded))
                    .foregroundStyle(Marca.enContra)
                    .minimumScaleFactor(0.5)
                    .lineLimit(1)
                    .privacySensitive()
                Text("a \(d.a)").font(.system(size: 13, weight: .medium)).foregroundStyle(Marca.texto).lineLimit(1)
            } else {
                Image(systemName: "checkmark.circle.fill").font(.system(size: 26)).foregroundStyle(Marca.aFavor)
                Text("Estáis en paz").font(.system(size: 15, weight: .bold)).foregroundStyle(Marca.texto)
            }
            Spacer(minLength: 2)
            Actualizado(e: e)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }
}
