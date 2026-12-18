# Traer un grupo de otra app (0.9.18)

En Inicio, el + › **Traer de otra app**. Se trae la gente, los gastos con su fecha y los pagos ya hechos. Los saldos quedan **igual, céntimo a céntimo**, que en la app de origen. En la app de origen no se borra nada.

## De dónde salen los datos

| App | Qué hace la persona | Qué se lee |
|---|---|---|
| **Tricount** (solo app de iPhone) | Grupo › Compartir › Copiar enlace, y lo pega | La app de iPhone (`ios/TrikiTown/Tricount.swift`, puente `tricount`) abre el enlace desde el propio móvil, igual que la app de Tricount. Devuelve las personas, quién pagó, la parte de cada uno, la moneda original y el cambio, la categoría, los reembolsos y los ingresos |
| **Splitwise** | Grupo › Ajustes › Exportar como hoja de cálculo, y sube el CSV | Columnas `Date, Description, Category, Cost, Currency` y una por persona con lo que gana o pierde en cada fila |

Tricount no deja entrar desde servidores: desde Supabase responde «Invalid client request» (probado el 18-dic-2026; desde otra máquina, el mismo código funciona). Por eso se lee desde el iPhone, y en la web y Android se ofrece Splitwise. La función `importa-tricount` se queda en `supabase/functions` por si Tricount lo abre o se usa otro intermediario.

Tricount no tiene una API pública. La función usa la misma que su app para abrir un enlace compartido, con una sesión anónima y sin la cuenta de nadie. Si Tricount la cambia, la app dice «Tricount no responde» y propone Splitwise. La función no guarda nada y solo devuelve los campos que se usan.

## Cómo se traduce (`src/domain/importa.js`)

- **Gasto normal:** sale con el mismo pagador y las mismas partes. Si las partes son las que daría el reparto a partes iguales de TrikiTown, va sin importes a mano. Si no, va con importes a mano (`fijos`).
- **Reembolso** de Tricount y **Payment** de Splitwise: una deuda saldada por cada persona que cobra.
- **Ingreso** de Tricount (por ejemplo, una devolución): no hay gastos negativos, así que sale un gasto por persona, «adelantado» a quien cobró. El saldo es el mismo.
- **Splitwise con varios pagadores:** sale un gasto por cada pagador, repartido en proporción entre quienes debían. El saldo es el mismo.
- **No se traen** (y la vista previa lo dice):
  - lo borrado en Tricount;
  - las filas de Splitwise en otra moneda, porque el CSV no trae el cambio;
  - las filas que no cambian ningún saldo.

## Viaje o Casa

En la vista previa se elige el tipo de Triki, con las mismas dos tarjetas que en «Nuevo grupo». Así, al añadir gastos después, el Triki tiene las funciones que tocan (en Casa, la fila «Se repite»).

- Si se encuentran gastos fijos, se propone **Casa**; si no, **Viaje o plan**.
- Los gastos fijos solo se enseñan (y se crean) con Casa. Con Viaje se avisa de que parece un piso.

## Gastos fijos

`buscaFijos` busca conceptos que se repiten (sin el mes ni el año: «Alquiler marzo» = «Alquiler abril»). Hacen falta 3 o más veces, cada semana o cada mes, con regularidad.

- Los que encuentra salen marcados en la vista previa.
- Con Casa elegido, los marcados se apuntan solos. Las reglas empiezan a contar desde hoy, así que no se apuntan meses atrasados.
- Si el importe cambia más de un 3 % entre veces, el fijo se marca como **variable** (por ejemplo, la luz).

## Pruebas

`tests/importa.test.mjs` usa los ejemplos de `tests/datos/`:
- `tricount-ejemplo.json` tiene la misma forma que la respuesta de Tricount;
- `splitwise-ejemplo.csv` es un CSV de Splitwise.

Comprueban:
- que los saldos coinciden con los de origen;
- que cada reparto suma su importe;
- que se detectan los fijos (alquiler fijo, luz variable, Netflix y semanales).

`tests/almacen.test.mjs` comprueba el Triki creado.
