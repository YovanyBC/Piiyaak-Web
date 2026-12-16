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
