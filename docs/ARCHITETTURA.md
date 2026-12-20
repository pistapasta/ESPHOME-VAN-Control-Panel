# ESP32_CAMPER – Architettura modulare ESPHome

## 1. Struttura

```
ESP32_CAMPER/
├── camper_main.yaml        identità, esp32, logger/api/ota/wifi, globali di sistema, packages
├── secrets.yaml            PLACEHOLDER: inserisci i tuoi valori
├── hardware.yaml           i2c, expander CH32V003, spi, display, touch, backlight, buzzer, CAN, RS485,
│                           psram, power-cycle GT911, base LVGL (display/touch/rotazione)
├── camper-webapp.js        webapp servita dal display (invariata)
├── fonts/materialdesignicons-webfont.ttf
├── devices/
│   ├── communication.yaml  ESP-NOW (peer, dispatcher rx_handler), SNTP, IP Wi-Fi
│   ├── solar.yaml          Renogy DCC MPPT: sensori, decodifica, card Home "Carica" e "Fotovoltaico"
│   ├── Shunt.yaml          INA226: sensori, decodifica, card Home "Consumi"
│   ├── temperature.yaml    DHT22: sensori, decodifica, card Home "Interno"
│   ├── battery.yaml        BMS JBD: sensori, comandi, decodifica, storico 12 h, pagine Batteria e Stato BMS
│   ├── lighting.yaml       2 Shelly Plus Uni (RPC), Rele_1..6, polling, pagina Relè
│   ├── truma.yaml          predisposizione, pagina vuota
│   └── vevor.yaml          (aggiunto) riscaldatore Vevor: sensori, comandi, decodifica, pagina webasto
└── interface/
    ├── fonts.yaml          tutti i font + default_font
    ├── styles.yaml         style_definitions (card, riga, nav, nav attivo)
    ├── navbar.yaml         navbar unica + logica di layout e di pagina attiva
    ├── webserver.yaml      web_server + js_include
    ├── home.yaml           (aggiunto) cornice pagina Home: titolo e orologio
    └── settings.yaml       (aggiunto) backlight, timeout, screensaver, diagnostica, riavvio, pagina Parametri
```
