# Datos y estilos del paquete de implementación (16-dic-2026)

- `contacto.json`, `equipo.json`, `territorios.json`: datos de la Entrega 0 del paquete
  «PIIYAAK_implementacion». Se usarán en las entregas 4 (Inicio, Apoya PIIYAAK) y 6
  (territorios). Más adelante deben venir del servidor también para la app.
- `src/styles/piiyaak/tokens.css`: colores y medidas de la nueva identidad (importado en
  `globals.css`; solo define variables, no cambia nada visible).
- `src/styles/piiyaak/componentes.css`: chumbe, etiqueta de lugar, transición, palabra por
  palabra, equipo y apoyo. **Todavía no se importa**: trae una regla global `nav a` que
  cambiaría los menús actuales; se integra en la Entrega 3 (marca).
- `public/media/{iconos,marca,identidad,sxita}`: recursos de `06_recursos`. Las fotos y las
  ilustraciones del paquete se suben en la Entrega 4 (por tamaño del archivo de despliegue).

## Comparación con lo que ya tenía la web (16-dic-2026)

| Del paquete | Ya existía | Decisión |
|---|---|---|
| `fotos/foto_lectura.webp` (1800×1350, 210 KB) | `public/banner.webp` (misma foto, 1600×1200, 349 KB) | Se deja la actual. Next.js entrega versiones optimizadas por tamaño de pantalla, así que el visitante no nota diferencia. |
| `fotos/foto_clase.webp` (1400×1120, 94 KB) | `public/banner2` (misma foto; antes .jpg de 2 MB y 4297 px) | Se deja la actual, ya pasada a .webp de 2400 px y 242 KB: es fondo a pantalla completa y 1400 px se vería borroso en monitores grandes. |
| `marca/grupo_ybc.webp` | `public/ybc.jpg` (logo del pie de página) | Se deja la actual (más nítida). |
| `marca/icono_app_180.png` | `public/apple-touch-icon-180.png` | Mismo dibujo; cambia el fondo al verde oscuro nuevo (#19221a). Se cambia en la Entrega 3 junto con todos los íconos y la app. |
| `marca/marca_vertical*.svg` | `public/logoPiiyaak*.png` | Cambio de marca: Entrega 3. |
| `identidad/chumbe.png` | — | Se quitó: es el mismo chumbe que `chumbe.webp` (3 veces más pesado). |
| Resto de `fotos/` | — | No existen en la web; se suben en la Entrega 4, cuando se usen. |
