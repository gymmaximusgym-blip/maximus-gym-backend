# 🚀 Maximus Gym Backend - Servidor de Notificaciones Push

Backend Node.js + Express que gestiona notificaciones push reales usando **Expo Push API**.

## 📋 Requisitos

- Node.js 16+ instalado
- npm o yarn

## 🔧 Instalación

```bash
cd maximus-gym-backend
npm install
```

## ▶️ Iniciar el servidor

```bash
npm start
```

El servidor se iniciará en `http://localhost:5000`

## 📡 Endpoints disponibles

### 1. Registrar un dispositivo
**POST** `/api/register-device`

```json
{
  "token": "ExponentPushToken[...]"
}
```

**Respuesta:**
```json
{
  "success": true,
  "message": "Dispositivo registrado correctamente",
  "totalDevices": 2
}
```

### 2. Enviar notificación a todos los dispositivos
**POST** `/api/send-notification`

```json
{
  "title": "¡Bienvenido!",
  "body": "Mensaje de prueba",
  "password": "maximus2026"
}
```

**Respuesta:**
```json
{
  "success": true,
  "message": "Notificación enviada correctamente",
  "sentTo": 2,
  "failed": 0
}
```

### 3. Ver estadísticas
**GET** `/api/stats`

**Respuesta:**
```json
{
  "registeredDevices": 2,
  "devices": ["ExponentPushToken[...]", "ExponentPushToken[...]"]
}
```

### 4. Estado del servidor
**GET** `/api/health`

**Respuesta:**
```json
{
  "status": "ok",
  "timestamp": "2026-02-22T14:25:00.000Z",
  "registeredDevices": 2
}
```

## 🔐 Seguridad

- La contraseña para enviar notificaciones es: `maximus2026`
- Los tokens se almacenan en memoria (se pierden al reiniciar)
- Para producción, usa una base de datos

## 📝 Notas

- Este backend usa la **Expo Push API** (gratuita)
- Los tokens de Expo Push se generan automáticamente en la app
- Cada dispositivo registrado recibe todas las notificaciones

## 🐛 Troubleshooting

Si las notificaciones no llegan:
1. Verifica que el dispositivo esté registrado: `GET /api/stats`
2. Comprueba que la app tenga permisos de notificación
3. Revisa los logs del servidor para errores
4. Asegúrate de que el token sea válido (comienza con `ExponentPushToken[`)
