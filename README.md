c# Frontend · Restaurante Aurora

Aplicación web construida con **React + Vite + TypeScript + Tailwind CSS** que consume la API del sistema de reservas del restaurante. Incluye el dashboard administrativo, wizard para crear reservas y módulos de clientes, mesas, calendario y reportes.

## 🚀 Características Principales

- **Wizard guiado** en 3 pasos con validaciones, búsqueda inteligente de clientes y resumen contextual.
- **Dashboard responsive** con sidebar colapsable/drawer móvil, monitor de mesas, notificaciones en tiempo real y tabla de reservas con filtros y paginación.
- **Calendario del día** con tarjetas por mesa y resumen superior.
- **CRUDs** de mesas y clientes (historial + puntos).
- **Reportes** de ocupación (rango de fechas, KPIs y gráfico de barras).
- Diseño profesional (glassmorphism, gradientes suaves) y 100 % responsive.

## 📦 Stack

- React 19 + Vite + TypeScript  
- Tailwind CSS 4  
- React Router 7  
- React Query 5  
- Axios para peticiones + Socket.IO client para notificaciones  
- react-hot-toast para avisos UI

## ⚙️ Configuración

```bash
git clone https://github.com/<tu-usuario>/restaurant-reservations-frontend.git
cd restaurant-reservations-frontend
npm install
cp .env.example .env   # VITE_API_URL=http://localhost:3000
```

### Scripts

| Comando          | Descripción                                     |
|------------------|-------------------------------------------------|
| `npm run dev`    | Arranca Vite (http://localhost:5173)            |
| `npm run build`  | Genera la build de producción (`dist/`)         |
| `npm run preview`| Sirve la build para verificación previa         |

## 📁 Estructura rápida

```
src/
├─ api/             # cliente Axios + helpers
├─ auth/            # contexto y rutas protegidas
├─ components/      # UI reutilizable (Modal, TableMonitor, StepIndicator…)
├─ layouts/         # PublicLayout + DashboardLayout responsivos
├─ pages/           # vistas: wizard, reservas, mesas, clientes, reportes, calendario, ajustes
├─ state/           # contextos (Auth, Config, Socket, Toast)
└─ utils/           # traducción de errores, helpers varios
```

## 🔑 Credenciales Demo

El seed del backend crea un usuario administrativo:  
`admin / admin123`

## 🧠 Notas de diseño/UX

- Sidebar se colapsa en desktop y se convierte en drawer en móviles.  
- Wizard muestra resúmenes y badges informativos (ubicación, estado, puntos).  
- Monitor de mesas y tabla de reservas usan colores consistentes para disponibilidad, asignación y alerta.  
- Calendario y reportes muestran tarjetas y gráficos con la misma estética.

## 📤 Despliegue

1. Configura `VITE_API_URL` al dominio del backend (por ejemplo, Render/Railway).  
2. Genera la build: `npm run build`.  
3. Sube el contenido de `dist/` a Netlify, Vercel, Cloudflare Pages o tu hosting preferido.

---

¡Listo! Ahora el restaurante tiene una interfaz moderna para gestionar reservas, clientes y horarios críticos.
