# QR Studio — Generador de códigos QR personalizados

Generador de códigos QR **100% estático** (HTML + CSS + JS vanilla, sin build ni backend), listo para desplegar en **Vercel**. Todo se genera en el navegador: nada se sube a ningún servidor.

## Características

- QR de cualquier URL o texto, con vista previa en vivo.
- **Color a tu gusto**: selector visual + campos HEX (`#`) y RGB sincronizados, con paletas de acceso rápido.
- **Degradados** (lineal o radial, con rotación) y color independiente para las esquinas ("ojos").
- **Fondo personalizable o transparente** (con avisos si el contraste compromete el escaneo).
- 6 estilos de puntos y varios estilos de esquinas, más control del margen (zona de silencio).
- **Logo central sin romper el escaneo**: al añadir una imagen, la corrección de errores sube automáticamente a **H (30% de redundancia)** y se despejan los puntos bajo el logo. Admite arrastrar y soltar, o pegar con `Ctrl+V`.
- Exporta a **PNG, SVG, JPEG o WEBP** en 256–2048 px, o copia el PNG directamente al portapapeles.

## Desarrollo local

Es un sitio estático; sirve la carpeta con cualquier servidor:

- **WAMP**: si la carpeta está en `C:\wamp64\www\qrgenerator`, abre <http://localhost/qrgenerator/>.
- O bien: `npx serve .`

## Desplegar en Vercel

**Opción A — con Git (recomendada)**

```bash
git init
git add -A
git commit -m "QR Studio"
```

Sube el repositorio a GitHub y en [vercel.com/new](https://vercel.com/new) importa el repo. Framework preset: **Other**, sin comando de build ni directorio de salida. Deploy.

**Opción B — CLI de Vercel**

```bash
npx vercel        # despliegue de prueba
npx vercel --prod # producción
```

## Estructura

```
index.html              Página principal
styles.css              Estilos (paleta azul informático / fondo blanco)
app.js                  Lógica: selector de color, estado, render y exportación
lib/qr-code-styling.js  Librería QR vendorizada (v1.9.2, MIT)
favicon.svg             Icono
```

## Créditos

by: [angelrxdriguez](https://github.com/angelrxdriguez) in GitHub · Motor QR: [qr-code-styling](https://github.com/kozakdenys/qr-code-styling) (MIT), incluida en `lib/` para no depender de CDNs en producción.
