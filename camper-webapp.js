// Camper - webapp servita direttamente dal display (web_server: js_include).
// Gira sullo stesso indirizzo del display: nessun hosting esterno, nessun CORS, login del browser incluso.
// Dati: Server-Sent Events su /events. Comandi: POST /button/<nome>/press e /switch/<nome>/toggle.
const ICON = {
  ScaleBalance: "M12,3C10.73,3 9.6,3.8 9.18,5H3V7H4.95L2,14C1.53,16 3,17 5.5,17C8,17 9.56,16 9,14L6.05,7H9.17C9.5,7.85 10.15,8.5 11,8.83V20H2V22H22V20H13V8.82C13.85,8.5 14.5,7.85 14.82,7H17.95L15,14C14.53,16 16,17 18.5,17C21,17 22.56,16 22,14L19.05,7H21V5H14.83C14.4,3.8 13.27,3 12,3M12,5A1,1 0 0,1 13,6A1,1 0 0,1 12,7A1,1 0 0,1 11,6A1,1 0 0,1 12,5M5.5,10.25L7,14H4L5.5,10.25M18.5,10.25L20,14H17L18.5,10.25Z",
  InboxArrowDownOutline: "M19 3H5A2 2 0 0 0 3 5V19A2 2 0 0 0 5 21H19A2 2 0 0 0 21 19V5A2 2 0 0 0 19 3M5 19V17H8.13A4.13 4.13 0 0 0 9.4 19M19 19H14.6A4.13 4.13 0 0 0 15.87 17H19M19 15H14V16A2 2 0 0 1 10 16V15H5V5H19M16 10H14V7H10V10H8L12 14",
  InboxArrowUpOutline: "M19 3H5A2 2 0 0 0 3 5V19A2 2 0 0 0 5 21H19A2 2 0 0 0 21 19V5A2 2 0 0 0 19 3M5 19V17H8.13A4.13 4.13 0 0 0 9.4 19M19 19H14.6A4.13 4.13 0 0 0 15.87 17H19M19 15H14V16A2 2 0 0 1 10 16V15H5V5H19M8 11H10V14H14V11H16L12 7",
  ClockEnd: "M12,1C8.14,1 5,4.14 5,8A7,7 0 0,0 12,15C15.86,15 19,11.87 19,8C19,4.14 15.86,1 12,1M12,3.15C14.67,3.15 16.85,5.32 16.85,8C16.85,10.68 14.67,12.85 12,12.85A4.85,4.85 0 0,1 7.15,8A4.85,4.85 0 0,1 12,3.15M11,5V8.69L14.19,10.53L14.94,9.23L12.5,7.82V5M15,16V19H3V21H15V24L19,20M19,20V24H21V16H19",
  ClockStart: "M12,1C8.14,1 5,4.14 5,8A7,7 0 0,0 12,15C15.86,15 19,11.87 19,8C19,4.14 15.86,1 12,1M12,3.15C14.67,3.15 16.85,5.32 16.85,8C16.85,10.68 14.67,12.85 12,12.85A4.85,4.85 0 0,1 7.15,8A4.85,4.85 0 0,1 12,3.15M11,5V8.69L14.19,10.53L14.94,9.23L12.5,7.82V5M4,16V24H6V21H18V24L22,20L18,16V19H6V16",
  RestartAlert: "M10 4.03V.633L5 5.63L10 10.63V6.03C11.5 6.03 13.11 6.63 14.21 7.73C16.5 10.13 16.5 13.93 14.21 16.23C12.91 17.53 11.11 18.13 9.4 17.93L8.9 19.93C11.31 20.23 13.81 19.53 15.61 17.63C18.7 14.53 18.7 9.43 15.61 6.33C14.11 4.83 12.11 4.03 10 4.03M4.31 17.63C5.11 18.43 6 19.03 7 19.43L7.61 17.43C6.91 17.13 6.31 16.73 5.81 16.23C3.91 14.43 3.5 11.63 4.61 9.43L3.11 7.93C1.31 11.03 1.71 15.03 4.31 17.63M20 13H22V7H20V13M20 17H22V15H20V17Z",
  ArrowLeft: "M20,11V13H8L13.5,18.5L12.08,19.92L4.16,12L12.08,4.08L13.5,5.5L8,11H20Z",
  ChevronRight: "M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z",
  Restart: "M12,4C14.1,4 16.1,4.8 17.6,6.3C20.7,9.4 20.7,14.5 17.6,17.6C15.8,19.5 13.3,20.2 10.9,19.9L11.4,17.9C13.1,18.1 14.9,17.5 16.2,16.2C18.5,13.9 18.5,10.1 16.2,7.7C15.1,6.6 13.5,6 12,6V10.6L7,5.6L12,0.6V4M6.3,17.6C3.7,15 3.3,11 5.1,7.9L6.6,9.4C5.5,11.6 5.9,14.4 7.8,16.2C8.3,16.7 8.9,17.1 9.6,17.4L9,19.4C8,19 7.1,18.4 6.3,17.6Z",
  LightbulbOff: "M12,2C9.76,2 7.78,3.05 6.5,4.68L16.31,14.5C17.94,13.21 19,11.24 19,9A7,7 0 0,0 12,2M3.28,4L2,5.27L5.04,8.3C5,8.53 5,8.76 5,9C5,11.38 6.19,13.47 8,14.74V17A1,1 0 0,0 9,18H14.73L18.73,22L20,20.72L3.28,4M9,20V21A1,1 0 0,0 10,22H14A1,1 0 0,0 15,21V20H9Z",
  StringLights: "M22.56 11.39C22.36 10.59 21.82 9.85 21.05 9.44L20.63 7.74C21.11 7.58 21.57 7.41 22 7.23V5C20 6.07 16.53 7.03 12 7.03S4 6.07 2 5V7.23C2.43 7.41 2.89 7.58 3.37 7.74L2.95 9.44C2.18 9.85 1.64 10.59 1.44 11.39C.905 13.57 .385 17.31 2.92 17.93C4 18.2 6 17.89 7.27 12.82C7.46 12 7.33 11.12 6.84 10.39L7.26 8.67C8.14 8.81 9.05 8.9 10 8.96V10.74C9.35 11.33 9 12.17 9 13C9 15.24 9.39 19 12 19C13.12 19 15 18.22 15 13C15 12.17 14.65 11.33 14 10.74V8.96C14.95 8.9 15.86 8.81 16.74 8.67L17.16 10.39C16.67 11.12 16.54 12 16.73 12.82C18 17.89 20 18.2 21.08 17.93C23.61 17.31 23.09 13.57 22.56 11.39M5.81 12.47C5.81 12.47 4.74 16.84 3.28 16.5C1.82 16.12 2.9 11.75 2.9 11.75S3.26 10.29 4.71 10.65 5.81 12.47 5.81 12.47M12 17.5C10.5 17.5 10.5 13 10.5 13S10.5 11.5 12 11.5 13.5 13 13.5 13 13.5 17.5 12 17.5M20.72 16.5C19.27 16.84 18.19 12.47 18.19 12.47S17.83 11 19.29 10.65 21.1 11.75 21.1 11.75 22.18 16.12 20.72 16.5Z",
  StringLightsOff: "M14 10.74V8.96C14.95 8.9 15.86 8.81 16.74 8.67L17.16 10.39C16.67 11.12 16.54 12 16.73 12.82C16.82 13.17 16.91 13.5 17 13.8L21.12 17.92C23.61 17.26 23.09 13.55 22.56 11.39C22.36 10.59 21.82 9.85 21.05 9.44L20.63 7.74C21.11 7.58 21.57 7.41 22 7.23V5C20 6.07 16.53 7.03 12 7.03C11.37 7.03 10.76 7 10.17 6.97M20.72 16.5C19.27 16.84 18.19 12.47 18.19 12.47S17.83 11 19.29 10.65 21.1 11.75 21.1 11.75 22.18 16.12 20.72 16.5M14.95 14.29L13.5 12.83V12.83L12.18 11.5H12.18L10 9.34V9.34L9.58 8.93H9.59L7.32 6.66H7.32L2.39 1.73L1.11 3L3.91 5.8C3.19 5.55 2.53 5.28 2 5V7.23C2.43 7.41 2.89 7.58 3.37 7.74L2.95 9.44C2.18 9.85 1.64 10.59 1.44 11.39C.905 13.57 .385 17.31 2.92 17.93C4 18.2 6 17.89 7.27 12.82C7.46 12 7.33 11.12 6.84 10.39L7.17 9.06L9.5 11.38C9.18 11.87 9 12.44 9 13C9 15.24 9.39 19 12 19C12.8 19 13.97 18.59 14.59 16.5L20.84 22.73L22.11 21.46L14.95 14.3L14.95 14.29M5.81 12.47C5.81 12.47 4.74 16.84 3.28 16.5C1.82 16.12 2.9 11.75 2.9 11.75S3.26 10.29 4.71 10.65 5.81 12.47 5.81 12.47M12 17.5C10.5 17.5 10.5 13 10.5 13S10.5 12.77 10.6 12.5L13.32 15.21C13.13 16.35 12.76 17.5 12 17.5Z",
  TrackLight: "M6,1V3H9V6.4L4.11,4.38L1.43,10.84L6.97,13.14L11.94,16.82L13.79,17.59L17.62,8.35L15.77,7.58L11,6.87V3H14V1H6M21.81,6.29L19.5,7.25L20.26,9.1L22.57,8.14L21.81,6.29M19.78,13.57L19,15.42L21.79,16.57L22.55,14.72L19.78,13.57M16.19,18.93L14.34,19.69L15.3,22L17.15,21.23L16.19,18.93Z",
  TrackLightOff: "M19.78 13.57L22.55 14.72L21.79 16.57L19 15.42L19.78 13.57M22.57 8.14L21.81 6.29L19.5 7.25L20.26 9.1L22.57 8.14M14.34 19.69L15.3 22L17.15 21.23L16.19 18.93L14.34 19.69M2.39 1.73L1.11 3L3.64 5.53L1.43 10.84L6.97 13.14L11.94 16.82L13.79 17.59L14.35 16.24L20.84 22.73L22.11 21.46L2.39 1.73M6.2 3L6 2.8V1H14V3H11V6.87L15.77 7.58L17.62 8.35L15.84 12.64L9 5.8V3H6.2Z",
  ElectricSwitch: "M1,11H3.17C3.58,9.83 4.69,9 6,9C6.65,9 7.25,9.21 7.74,9.56L14.44,4.87L15.58,6.5L8.89,11.2C8.96,11.45 9,11.72 9,12A3,3 0 0,1 6,15C4.69,15 3.58,14.17 3.17,13H1V11M23,11V13H20.83C20.42,14.17 19.31,15 18,15A3,3 0 0,1 15,12A3,3 0 0,1 18,9C19.31,9 20.42,9.83 20.83,11H23M6,11A1,1 0 0,0 5,12A1,1 0 0,0 6,13A1,1 0 0,0 7,12A1,1 0 0,0 6,11M18,11A1,1 0 0,0 17,12A1,1 0 0,0 18,13A1,1 0 0,0 19,12A1,1 0 0,0 18,11Z",
  ElectricSwitchClosed: "M20.83 11A3 3 0 0 0 15.18 11H8.82A3 3 0 0 0 3.17 11H1V13H3.17A3 3 0 0 0 8.82 13H15.18A3 3 0 0 0 20.83 13H23V11M6 13A1 1 0 1 1 7 12A1 1 0 0 1 6 13M18 13A1 1 0 1 1 19 12A1 1 0 0 1 18 13Z",
  Fire: "M17.66 11.2C17.43 10.9 17.15 10.64 16.89 10.38C16.22 9.78 15.46 9.35 14.82 8.72C13.33 7.26 13 4.85 13.95 3C13 3.23 12.17 3.75 11.46 4.32C8.87 6.4 7.85 10.07 9.07 13.22C9.11 13.32 9.15 13.42 9.15 13.55C9.15 13.77 9 13.97 8.8 14.05C8.57 14.15 8.33 14.09 8.14 13.93C8.08 13.88 8.04 13.83 8 13.76C6.87 12.33 6.69 10.28 7.45 8.64C5.78 10 4.87 12.3 5 14.47C5.06 14.97 5.12 15.47 5.29 15.97C5.43 16.57 5.7 17.17 6 17.7C7.08 19.43 8.95 20.67 10.96 20.92C13.1 21.19 15.39 20.8 17.03 19.32C18.86 17.66 19.5 15 18.56 12.72L18.43 12.46C18.22 12 17.66 11.2 17.66 11.2M14.5 17.5C14.22 17.74 13.76 18 13.4 18.1C12.28 18.5 11.16 17.94 10.5 17.28C11.69 17 12.4 16.12 12.61 15.23C12.78 14.43 12.46 13.77 12.33 13C12.21 12.26 12.23 11.63 12.5 10.94C12.69 11.32 12.89 11.7 13.13 12C13.9 13 15.11 13.44 15.37 14.8C15.41 14.94 15.43 15.08 15.43 15.23C15.46 16.05 15.1 16.95 14.5 17.5H14.5Z",
  Fan: "M12,11A1,1 0 0,0 11,12A1,1 0 0,0 12,13A1,1 0 0,0 13,12A1,1 0 0,0 12,11M12.5,2C17,2 17.11,5.57 14.75,6.75C13.76,7.24 13.32,8.29 13.13,9.22C13.61,9.42 14.03,9.73 14.35,10.13C18.05,8.13 22.03,8.92 22.03,12.5C22.03,17 18.46,17.1 17.28,14.73C16.78,13.74 15.72,13.3 14.79,13.11C14.59,13.59 14.28,14 13.88,14.34C15.87,18.03 15.08,22 11.5,22C7,22 6.91,18.42 9.27,17.24C10.25,16.75 10.69,15.71 10.89,14.79C10.4,14.59 9.97,14.27 9.65,13.87C5.96,15.85 2,15.07 2,11.5C2,7 5.56,6.89 6.74,9.26C7.24,10.25 8.29,10.68 9.22,10.87C9.41,10.39 9.73,9.97 10.14,9.65C8.15,5.96 8.94,2 12.5,2Z",
  FanPlus: "M13 19C13 17.59 13.5 16.3 14.3 15.28C14.17 14.97 14.03 14.65 13.86 14.34C14.26 14 14.57 13.59 14.77 13.11C15.26 13.21 15.78 13.39 16.25 13.67C17.07 13.25 18 13 19 13C20.05 13 21.03 13.27 21.89 13.74C21.95 13.37 22 12.96 22 12.5C22 8.92 18.03 8.13 14.33 10.13C14 9.73 13.59 9.42 13.11 9.22C13.3 8.29 13.74 7.24 14.73 6.75C17.09 5.57 17 2 12.5 2C8.93 2 8.14 5.96 10.13 9.65C9.72 9.97 9.4 10.39 9.21 10.87C8.28 10.68 7.23 10.25 6.73 9.26C5.56 6.89 2 7 2 11.5C2 15.07 5.95 15.85 9.64 13.87C9.96 14.27 10.39 14.59 10.88 14.79C10.68 15.71 10.24 16.75 9.26 17.24C6.9 18.42 7 22 11.5 22C12.31 22 13 21.78 13.5 21.41C13.19 20.67 13 19.86 13 19M12 13C11.43 13 11 12.55 11 12S11.43 11 12 11C12.54 11 13 11.45 13 12S12.54 13 12 13M20 15V18H23V20H20V23H18V20H15V18H18V15H20Z",
  FanMinus: "M13 19C13 17.59 13.5 16.3 14.3 15.28C14.17 14.97 14.03 14.65 13.86 14.34C14.26 14 14.57 13.59 14.77 13.11C15.26 13.21 15.78 13.39 16.25 13.67C17.07 13.25 18 13 19 13C20.05 13 21.03 13.27 21.89 13.74C21.95 13.37 22 12.96 22 12.5C22 8.92 18.03 8.13 14.33 10.13C14 9.73 13.59 9.42 13.11 9.22C13.3 8.29 13.74 7.24 14.73 6.75C17.09 5.57 17 2 12.5 2C8.93 2 8.14 5.96 10.13 9.65C9.72 9.97 9.4 10.39 9.21 10.87C8.28 10.68 7.23 10.25 6.73 9.26C5.56 6.89 2 7 2 11.5C2 15.07 5.95 15.85 9.64 13.87C9.96 14.27 10.39 14.59 10.88 14.79C10.68 15.71 10.24 16.75 9.26 17.24C6.9 18.42 7 22 11.5 22C12.31 22 13 21.78 13.5 21.41C13.19 20.67 13 19.86 13 19M12 13C11.43 13 11 12.55 11 12S11.43 11 12 11C12.54 11 13 11.45 13 12S12.54 13 12 13M23 18V20H15V18H23Z",
  ImageFilterHdr: "M14,6L10.25,11L13.1,14.8L11.5,16C9.81,13.75 7,10 7,10L1,18H23L14,6Z",
  SwapHorizontal: "M21,9L17,5V8H10V10H17V13M7,11L3,15L7,19V16H14V14H7V11Z",
  ThermometerPlus: "M19 11V8H17V11H14V13H17V16H19V13H22V11M11 13V5C11 3.34 9.66 2 8 2S5 3.34 5 5V13C2.79 14.66 2.34 17.79 4 20S8.79 22.66 11 21 13.66 16.21 12 14C11.72 13.62 11.38 13.28 11 13M8 4C8.55 4 9 4.45 9 5V8H7V5C7 4.45 7.45 4 8 4Z",
  ThermometerMinus: "M22 11H14V13H22V11M11 13V5C11 3.34 9.66 2 8 2S5 3.34 5 5V13C2.79 14.66 2.34 17.79 4 20S8.79 22.66 11 21 13.66 16.21 12 14C11.72 13.62 11.38 13.28 11 13M8 4C8.55 4 9 4.45 9 5V8H7V5C7 4.45 7.45 4 8 4Z",
  HomeThermometerOutline: "M19 8C20.11 8 21 8.9 21 10V16.76C21.61 17.31 22 18.11 22 19C22 20.66 20.66 22 19 22C17.34 22 16 20.66 16 19C16 18.11 16.39 17.31 17 16.76V10C17 8.9 17.9 8 19 8M19 9C18.45 9 18 9.45 18 10V11H20V10C20 9.45 19.55 9 19 9M12 5.69L7 10.19V18H14.1L14 19L14.1 20H5V12H2L12 3L16.4 6.96C15.89 7.4 15.5 7.97 15.25 8.61L12 5.69Z",
  Radiator: "M7.95,3L6.53,5.19L7.95,7.4H7.94L5.95,10.5L4.22,9.6L5.64,7.39L4.22,5.19L6.22,2.09L7.95,3M13.95,2.89L12.53,5.1L13.95,7.3L13.94,7.31L11.95,10.4L10.22,9.5L11.64,7.3L10.22,5.1L12.22,2L13.95,2.89M20,2.89L18.56,5.1L20,7.3V7.31L18,10.4L16.25,9.5L17.67,7.3L16.25,5.1L18.25,2L20,2.89M2,22V14A2,2 0 0,1 4,12H20A2,2 0 0,1 22,14V22H20V20H4V22H2M6,14A1,1 0 0,0 5,15V17A1,1 0 0,0 6,18A1,1 0 0,0 7,17V15A1,1 0 0,0 6,14M10,14A1,1 0 0,0 9,15V17A1,1 0 0,0 10,18A1,1 0 0,0 11,17V15A1,1 0 0,0 10,14M14,14A1,1 0 0,0 13,15V17A1,1 0 0,0 14,18A1,1 0 0,0 15,17V15A1,1 0 0,0 14,14M18,14A1,1 0 0,0 17,15V17A1,1 0 0,0 18,18A1,1 0 0,0 19,17V15A1,1 0 0,0 18,14Z",
  CarBattery: "M4,3V6H1V20H23V6H20V3H14V6H10V3H4M3,8H21V18H3V8M15,10V12H13V14H15V16H17V14H19V12H17V10H15M5,12V14H11V12H5Z",
  Bluetooth: "M14.88,16.29L13,18.17V14.41M13,5.83L14.88,7.71L13,9.58M17.71,7.71L12,2H11V9.58L6.41,5L5,6.41L10.59,12L5,17.58L6.41,19L11,14.41V22H12L17.71,16.29L13.41,12L17.71,7.71Z",
  BluetoothOff: "M13,5.83L14.88,7.71L13.28,9.31L14.69,10.72L17.71,7.7L12,2H11V7.03L13,9.03M5.41,4L4,5.41L10.59,12L5,17.59L6.41,19L11,14.41V22H12L16.29,17.71L18.59,20L20,18.59M13,18.17V14.41L14.88,16.29",
  Engine: "M7,4V6H10V8H7L5,10V13H3V10H1V18H3V15H5V18H8L10,20H18V16H20V19H23V9H20V12H18V8H12V6H15V4H7Z",
  SolarPowerVariant: "M3.33 16H11V13H4L3.33 16M13 16H20.67L20 13H13V16M21.11 18H13V22H22L21.11 18M2 22H11V18H2.89L2 22M11 8H13V11H11V8M15.76 7.21L17.18 5.79L19.3 7.91L17.89 9.33L15.76 7.21M4.71 7.91L6.83 5.79L8.24 7.21L6.12 9.33L4.71 7.91M3 2H6V4H3V2M18 2H21V4H18V2M12 7C14.76 7 17 4.76 17 2H7C7 4.76 9.24 7 12 7Z",
  Flash: "M7,2V13H10V22L17,10H13L17,2H7Z",
  Thermometer: "M15 13V5A3 3 0 0 0 9 5V13A5 5 0 1 0 15 13M12 4A1 1 0 0 1 13 5V8H11V5A1 1 0 0 1 12 4Z",
  LightbulbOnOutline: "M20,11H23V13H20V11M1,11H4V13H1V11M13,1V4H11V1H13M4.92,3.5L7.05,5.64L5.63,7.05L3.5,4.93L4.92,3.5M16.95,5.63L19.07,3.5L20.5,4.93L18.37,7.05L16.95,5.63M12,6A6,6 0 0,1 18,12C18,14.22 16.79,16.16 15,17.2V19A1,1 0 0,1 14,20H10A1,1 0 0,1 9,19V17.2C7.21,16.16 6,14.22 6,12A6,6 0 0,1 12,6M14,21V22A1,1 0 0,1 13,23H11A1,1 0 0,1 10,22V21H14M11,18H13V15.87C14.73,15.43 16,13.86 16,12A4,4 0 0,0 12,8A4,4 0 0,0 8,12C8,13.86 9.27,15.43 11,15.87V18Z",
  PowerSocketDe: "M4.22 2A2.22 2.22 0 0 0 2 4.22V19.78C2 21 3 22 4.22 22H19.78A2.22 2.22 0 0 0 22 19.78V4.22C22 3 21 2 19.78 2H4.22M11 4.07V6H13V4.07A8 8 0 0 1 20 12A8 8 0 0 1 13 19.93V18H11V19.93A8 8 0 0 1 4 12A8 8 0 0 1 11 4.07M7.5 10.5A1.5 1.5 0 0 0 6 12C6 12.83 6.66 13.5 7.5 13.5A1.5 1.5 0 0 0 9 12A1.5 1.5 0 0 0 7.5 10.5M16.5 10.5A1.5 1.5 0 0 0 15 12A1.5 1.5 0 0 0 16.5 13.5A1.5 1.5 0 0 0 18 12A1.5 1.5 0 0 0 16.5 10.5Z",
  AlarmLight: "M6,6.9L3.87,4.78L5.28,3.37L7.4,5.5L6,6.9M13,1V4H11V1H13M20.13,4.78L18,6.9L16.6,5.5L18.72,3.37L20.13,4.78M4.5,10.5V12.5H1.5V10.5H4.5M19.5,10.5H22.5V12.5H19.5V10.5M6,20H18A2,2 0 0,1 20,22H4A2,2 0 0,1 6,20M12,5A6,6 0 0,1 18,11V19H6V11A6,6 0 0,1 12,5Z",
  Stairs: "M15,5V9H11V13H7V17H3V20H10V16H14V12H18V8H22V5H15Z",
  Home: "M10,20V14H14V20H19V12H22L12,3L2,12H5V20H10Z",
  WaterPercent: "M12,3.25C12,3.25 6,10 6,14C6,17.32 8.69,20 12,20A6,6 0 0,0 18,14C18,10 12,3.25 12,3.25M14.47,9.97L15.53,11.03L9.53,17.03L8.47,15.97M9.75,10A1.25,1.25 0 0,1 11,11.25A1.25,1.25 0 0,1 9.75,12.5A1.25,1.25 0 0,1 8.5,11.25A1.25,1.25 0 0,1 9.75,10M14.25,14.5A1.25,1.25 0 0,1 15.5,15.75A1.25,1.25 0 0,1 14.25,17A1.25,1.25 0 0,1 13,15.75A1.25,1.25 0 0,1 14.25,14.5Z",
  InformationOutline: "M11,9H13V7H11M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M11,17H13V11H11V17Z",
  AlertCircleOutline: "M11,15H13V17H11V15M11,7H13V13H11V7M12,2C6.47,2 2,6.5 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,20A8,8 0 0,1 4,12A8,8 0 0,1 12,4A8,8 0 0,1 20,12A8,8 0 0,1 12,20Z",
  CheckCircleOutline: "M12 2C6.5 2 2 6.5 2 12S6.5 22 12 22 22 17.5 22 12 17.5 2 12 2M12 20C7.59 20 4 16.41 4 12S7.59 4 12 4 20 7.59 20 12 16.41 20 12 20M16.59 7.58L10 14.17L7.41 11.59L6 13L10 17L18 9L16.59 7.58Z",
  HeatingCoil: "M19 17C20.21 17 22 16.2 22 14S20.21 11 19 11H17V9H19C21.2 9 22 7.21 22 6C22 3.8 20.21 3 19 3H17V2H16V3H8V2H7V3H2V5H7V7H5C3.79 7 2 7.8 2 10S3.79 13 5 13H7V15H5C3.79 15 2 15.8 2 18S3.79 21 5 21H7V22H8V21H16V22H17V21H22V19H17V17H19M19 13C19.45 13 20 13.19 20 14S19.45 15 19 15H17V13H19M16 11H8V9H16V11M19 5C19.45 5 20 5.2 20 6C20 6.45 19.81 7 19 7H17V5H19M8 5H16V7H8V5M5 11C4.55 11 4 10.81 4 10S4.55 9 5 9H7V11H5M8 13H16V15H8V13M5 19C4.55 19 4 18.81 4 18S4.55 17 5 17H7V19H5M16 19H8V17H16V19Z"
};

(async () => {
  'use strict';

  /* ---------- Testi: file di lingua del firmware (interface/language/XX.txt, servito su /0.css) ---------- */
  const L = {};
  try {
    const r = await fetch('/0.css');
    if (r.ok) (await r.text()).replace(/^\s*t_(\w+):\s*"(.*)"\s*$/gm, (_, k, v) => { L[k] = v; });
  } catch (e) { /* senza file restano visibili le chiavi */ }
  const tr = (k) => L[k] || k;

  /* ---------- Impostazioni pagina ---------- */
  const head = document.head;
  const meta = (n, c) => { const m = document.createElement('meta'); m.name = n; m.content = c; head.appendChild(m); };
  meta('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover');
  meta('theme-color', '#0e1116');
  meta('apple-mobile-web-app-capable', 'yes');
  meta('mobile-web-app-capable', 'yes');
  meta('apple-mobile-web-app-status-bar-style', 'black-translucent');
  document.title = tr('titolo');

  const css = `
  :root{--bg:#0e1116;--card:#1a1f27;--line:#2a313c;--txt:#e6e9ee;--mut:#9aa4b2;--dim:#4b5563;
    --green:#4ade80;--amber:#fbbf24;--orange:#fb923c;--blue:#60a5fa;--red:#f87171;color-scheme:dark}
  *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
  html,body{margin:0;background:var(--bg);color:var(--txt);font:16px/1.3 system-ui,-apple-system,Roboto,sans-serif}
  body{min-height:100vh;padding:env(safe-area-inset-top) 0 calc(76px + env(safe-area-inset-bottom))}
  header{display:flex;align-items:center;justify-content:space-between;padding:14px 16px 6px}
  h1{font-size:20px;font-weight:600;margin:0}
  .pill{font-size:12px;padding:4px 10px;border-radius:99px;border:1px solid var(--line);color:var(--mut)}
  .pill.ok{color:var(--green);border-color:#1f5f3a}.pill.warn{color:var(--amber);border-color:#6b5513}.pill.bad{color:var(--red);border-color:#7a2d2d}
  main{padding:6px 16px 16px;max-width:560px;margin:0 auto}
  section{display:none}section.on{display:block}
  .grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px;position:relative;min-height:112px}
  .card.wide{grid-column:1/-1;min-height:0}
  .lbl{font-size:13px;color:var(--mut)}
  .big{font-size:34px;font-weight:500;margin:14px 0 4px;white-space:nowrap}
  .sub{font-size:13px;color:var(--mut)}
  .ic{width:28px;height:28px;fill:currentColor;flex:none}
  .card>.ic{position:absolute;right:12px;top:10px;width:40px;height:40px}
  .g{color:var(--green)}.a{color:var(--amber)}.o{color:var(--orange)}.b{color:var(--blue)}.r{color:var(--red)}.m{color:var(--mut)}
  .bar{height:12px;border-radius:6px;background:var(--line);overflow:hidden;margin:10px 0 6px}
  .bar>i{display:block;height:100%;width:0;background:var(--green);border-radius:6px;transition:width .4s}
  .row{display:flex;justify-content:space-between;gap:8px}
  .kv{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
  .kv b{display:block;font-size:20px;font-weight:500;margin-top:2px}
  .tag{display:inline-flex;align-items:center;gap:6px;padding:8px 12px;border:1px solid var(--line);border-radius:12px;font-size:14px;color:var(--mut)}
  .tag.on{color:var(--txt);border-color:var(--blue)}
  .btn{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;background:var(--card);border:1px solid var(--line);
    border-radius:12px;color:var(--txt);font:inherit;font-size:12px;padding:6px 2px;min-height:72px;cursor:pointer;width:100%}
  .btn .ic{width:36px;height:36px}.btn span{color:var(--mut)}
  .btn:active{transform:scale(.97)}
  .btn.on{border-width:2px}.btn.dim .ic{color:var(--dim)}
  .btn.lg{min-height:150px;font-size:18px}.btn.lg .ic{width:60px;height:60px}.btn.lg span{font-size:18px}
  .btn.lg{position:relative}.btn.lg.dim{opacity:.45}
  .btn .inp{position:absolute;left:8px;bottom:8px;display:flex}.btn .inp .ic{width:22px;height:22px;color:#6b7482}
  .btn .inp.act .ic{color:var(--blue)}
  .chips{display:grid;grid-template-columns:repeat(6,1fr);gap:5px}
  .chip{text-align:center;font-size:clamp(9px,2.7vw,12px);padding:9px 0;border:1px solid var(--line);border-radius:10px;background:var(--card);color:#6b7482;white-space:nowrap}
  .chip.on{color:var(--txt);border-width:2px;background:#242b36}
  .stat{text-align:center;font-size:13px;color:var(--mut);margin:10px 0}
  .th{display:grid;grid-template-columns:84px 1fr 84px;gap:8px;align-items:start}
  .col{display:grid;gap:8px}
  .mid{text-align:center;min-width:0}
  .mid .cap{font-size:12px;color:var(--mut)}
  .mid .goal{font-size:clamp(52px,17vw,84px);font-weight:300;line-height:1.05;margin:4px 0 10px}
  .two{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:10px}
  .two>div{display:flex;flex-direction:column;align-items:center}
  .two .ic{width:22px;height:22px}.two .v{font-size:18px}.two .k{font-size:11px;color:var(--mut)}
  .fan{display:flex;align-items:center;justify-content:center;gap:10px;font-size:34px}
  .fan .ic{width:46px;height:46px}
  .volt{display:flex;align-items:center;justify-content:center;gap:10px;margin-top:14px;font-size:18px}
  .volt .ic{width:22px;height:22px}
  table{width:100%;border-collapse:collapse}td{padding:9px 0;border-bottom:1px solid var(--line);font-size:15px}
  td:last-child{text-align:right;font-variant-numeric:tabular-nums}tr:last-child td{border:0}
  nav{position:fixed;left:0;right:0;bottom:0;display:flex;gap:8px;padding:8px 12px calc(8px + env(safe-area-inset-bottom));background:var(--bg);border-top:1px solid var(--line)}
  nav button{flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;background:var(--card);border:1px solid var(--line);border-radius:12px;color:var(--mut);font:inherit;font-size:11px;padding:6px 0;cursor:pointer}
  nav button .ic{width:26px;height:26px}
  nav button.on{border:2px solid var(--blue);color:var(--txt)}
  #toast{position:fixed;left:50%;bottom:calc(88px + env(safe-area-inset-bottom));transform:translateX(-50%);background:#242b36;border:1px solid var(--line);
    padding:10px 16px;border-radius:12px;font-size:14px;opacity:0;pointer-events:none;transition:opacity .2s}
  #toast.show{opacity:1}
  svg.spark{width:100%;height:80px;display:block}
  .back{display:inline-flex;align-items:center;gap:6px;background:none;border:0;color:var(--blue);font:inherit;padding:4px 0 10px;cursor:pointer}
  .back .ic{width:22px;height:22px}
  .st{display:flex;align-items:center;gap:12px;text-align:left}.st .ic{width:40px;height:40px;color:var(--dim);flex:none}
  .st .v{font-size:20px;color:var(--mut)}.st .n{font-size:13px;color:var(--mut)}
  .btn.st{flex-direction:row;justify-content:flex-start;padding:10px 12px;font-size:13px}.btn.st .ic{width:40px;height:40px}
  .card.click{cursor:pointer}.card .chev{position:absolute;right:10px;top:12px;width:24px;height:24px;color:var(--mut)}
  .act{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .act .btn{min-height:56px;font-size:14px}
  @media (prefers-color-scheme:light){:root{--bg:#f3f5f8;--card:#fff;--line:#d9dee6;--txt:#10151c;--mut:#5b6573;--dim:#b4bcc8;color-scheme:light}
    .chip.on{background:#e8eef8}#toast{background:#fff}}
  `;
  const st = document.createElement('style'); st.textContent = css; head.appendChild(st);

  /* ---------- Utilita' ---------- */
  const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[n] || ''}"/></svg>`;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const S = {};   // chiave normalizzata -> { v }
  const norm = (id) => {
    let t = String(id || '');
    const i = t.lastIndexOf('/');
    if (i >= 0) t = t.slice(i + 1); else { const j = t.indexOf('-'); if (j >= 0) t = t.slice(j + 1); }
    return t.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  };
  const num = (k) => { const s = S[k]; return s && typeof s.v === 'number' && isFinite(s.v) ? s.v : NaN; };
  const on = (k) => { const s = S[k]; return !!(s && (s.v === true || s.v === 'ON' || s.v === 'on' || s.v === 1)); };
  const txt = (k) => { const s = S[k]; return s && s.v != null ? String(s.v) : ''; };
  const b = (k, d = 0, u = '') => `<span data-k="${k}" data-d="${d}" data-u="${u}">--</span>`;

  /* ---------- Comandi ---------- */
  let toastT;
  const toast = (m) => { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 1600); };
  async function post(path) { const r = await fetch(path, { method: 'POST' }); return r.ok; }
  // Gli URL REST usano il nome dell'entita' (anche con spazi); le versioni vecchie di ESPHome usavano l'object_id.
  async function send(domain, name, action, okMsg) {
    let ok = false;
    try {
      ok = await post(`/${domain}/${encodeURIComponent(name)}/${action}`);
      if (!ok) ok = await post(`/${domain}/${name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}/${action}`);
    } catch (e) { ok = false; }
    toast(ok ? okMsg : tr('comando_ko'));
    if (ok && navigator.vibrate) navigator.vibrate(15);
  }
  const press = (name, msg = tr('comando_ok')) => send('button', name, 'press', msg);

  /* ---------- Pagine ---------- */
  const card = (cls, ic, label, big, sub) =>
    `<div class="card">${icon(ic, cls)}<div class="lbl">${label}</div><div class="big ${cls}">${big}</div><div class="sub">${sub}</div></div>`;

  // [switch, nome, icona accesa, icona spenta, shelly (0 = nessuno)]
  const REL = [
    ['Rele_1', tr('rele_1'), 'LightbulbOnOutline', 'LightbulbOff', 1],
    ['Rele_2', tr('rele_2'), 'StringLights', 'StringLightsOff', 1],
    ['Rele_3', tr('rele_3'), 'TrackLight', 'TrackLightOff', 2],
    ['Rele_4', tr('rele_4'), 'PowerSocketDe', 'PowerSocketDe', 2],
    ['Rele_5', tr('rele_5'), 'AlarmLight', 'AlarmLight', 0],
    ['Rele_6', tr('rele_6'), 'Stairs', 'Stairs', 0]];
  const vbtn = (cmd, ic, label, id) => `<button class="btn" id="${id}" data-cmd="${cmd}">${icon(ic)}<span>${label}</span></button>`;

  const PAGES = {
    home: `
      <div class="grid">
        <div class="card wide"><div class="row"><div class="lbl">${tr('batteria_servizi')}</div><div>${b('bms_state_of_charge', 0, ' %')}</div></div>
          <div class="bar"><i data-bar="bms_state_of_charge"></i></div>
          <div class="row sub"><span>${b('bms_voltage', 2, ' V')}</span><span>${b('bms_current', 2, ' A')}</span><span>${b('bms_capacity', 1, ' Ah')}</span></div></div>
        ${card('g', 'Engine', tr('carica'), b('dcc_bm_power', 0, ' W'), `${b('dcc_bm_volt', 1, ' V')} / ${b('dcc_bm_amps', 1, ' A')}`)}
        ${card('a', 'SolarPowerVariant', tr('fotovoltaico'), b('dcc_fv_power', 0, ' W'), `${b('dcc_fv_volt', 1, ' V')} / ${b('dcc_fv_amps', 1, ' A')}`)}
        ${card('o', 'Flash', tr('consumi'), b('shunt_power', 0, ' W'), `${b('shunt_volt', 1, ' V')} / ${b('shunt_amps', 2, ' A')}`)}
        ${card('b', 'Thermometer', tr('interno'), b('dht_temperature', 1, ' °C'), `${tr('umidita')} ${b('dht_humidity', 0, ' %')}`)}
        <div class="card wide"><div class="lbl">${tr('caricabatterie')}</div><div style="margin-top:6px" data-t="dcc_status">--</div></div>
      </div>`,
    bms: `
      <div class="grid">
        <div class="card wide click" data-go="bmsstato">${icon('ChevronRight', 'chev')}<div class="row"><div class="lbl">${tr('stato_carica')}</div><div class="big" style="margin:0 28px 0 0;font-size:26px">${b('bms_state_of_charge', 0, ' %')}</div></div>
          <div class="bar"><i data-bar="bms_state_of_charge"></i></div>
          <div class="sub">${b('bms_capacity', 1, ' Ah')} · ${tr('tocca_dettagli')}</div></div>
        <div class="card wide"><div class="kv">
          <div><span class="lbl">${tr('tensione')}</span><b>${b('bms_voltage', 2, ' V')}</b></div>
          <div><span class="lbl">${tr('corrente')}</span><b>${b('bms_current', 2, ' A')}</b></div>
          <div><span class="lbl">${tr('temperatura')}</span><b>${b('bms_temperature', 1, ' °C')}</b></div></div></div>
        <div class="card wide"><div class="row"><span class="g">${tr('carica')} ${b('bms_power_charging', 0, ' W')}</span><span class="a">${tr('scarica')} ${b('bms_power_discharging', 0, ' W')}</span></div>
          <svg class="spark" id="spark" viewBox="0 0 300 80" preserveAspectRatio="none"></svg>
          <div class="row sub"><span>${tr('ultimi_30')}</span></div></div>
        <div class="card wide"><div id="bmsErr" class="lbl">--</div></div>
      </div>`,
    bmsstato: `
      <button class="back" data-go="bms">${icon('ArrowLeft')}${tr('batteria')}</button>
      <div class="grid">
        <div class="card st" style="min-height:0">${icon('ScaleBalance', 'ico')}<div><div class="n">${tr('bilanciamento')}</div><div class="v" id="bsBalV">--</div></div></div>
        <div class="card st" style="min-height:0">${icon('Radiator', 'ico')}<div><div class="n">${tr('riscaldamento')}</div><div class="v" id="bsHeatV">--</div></div></div>
        <button class="btn st" data-bms="BMS Charging Toggle">${icon('InboxArrowDownOutline', 'ico')}<div><div class="n">${tr('charging')}</div><div class="v" id="bsChgV">--</div></div></button>
        <button class="btn st" data-bms="BMS Discharging Toggle">${icon('InboxArrowUpOutline', 'ico')}<div><div class="n">${tr('discharging')}</div><div class="v" id="bsDisV">--</div></div></button>
        <div class="card st" style="min-height:0">${icon('ClockEnd', 'ico')}<div><div class="n">${tr('tempo_carica')}</div><div class="v" id="bsTchg">--</div></div></div>
        <div class="card st" style="min-height:0">${icon('ClockStart', 'ico')}<div><div class="n">${tr('tempo_scarica')}</div><div class="v" id="bsTdis">--</div></div></div>
        <button class="btn st" id="bmsClear" style="grid-column:1/-1;justify-content:center">${icon('RestartAlert', 'r')}<span style="font-size:18px;color:var(--txt)">${tr('clear_alarm')}</span></button>
      </div>`,
    rele: `
      <div class="grid">
        ${REL.map(([n, l, , off, sh], i) => `<button class="btn lg" data-sw="${n}" data-i="${i}">${icon(off, 'main')}<span>${l}</span>${sh ? `<i class="inp">${icon('ElectricSwitch')}</i>` : ''}</button>`).join('')}
      </div>
      <p class="sub" style="text-align:center;margin-top:14px">${tr('tocco_rele')}</p>`,
    vevor: `
      <div class="chips" id="vChips">${['ready', 'warmup', 'selftest', 'ignition', 'heating', 'shutdown'].map((n) => `<div class="chip">${tr('vv_' + n)}</div>`).join('')}</div>
      <div class="stat" id="vSub">${tr('vv_attesa')}</div>
      <div class="th">
        <div class="col">${vbtn('Vevor_Temp_Up', 'ThermometerPlus', tr('temp_piu'), 'vTp')}${vbtn('Vevor_Temp_Down', 'ThermometerMinus', tr('temp_meno'), 'vTm')}
          ${vbtn('Vevor_Heat', 'Fire', tr('accensione'), 'vFire')}${vbtn('Vevor_Mode', 'SwapHorizontal', tr('modo'), 'vMode')}</div>
        <div class="mid">
          <div class="cap" id="vCap">${tr('temp_richiesta')}</div>
          <div class="goal" id="vGoal">--</div>
          <div class="two">
            <div>${icon('HomeThermometerOutline', 'b')}<span class="v" id="vRoom">--</span><span class="k">${tr('room')}</span></div>
            <div>${icon('Radiator', 'o')}<span class="v" id="vShell">--</span><span class="k">${tr('shell')}</span></div></div>
          <div class="fan">${icon('Fan', 'm')}<span id="vFan">--</span></div>
          <div class="cap">${tr('vel_ventola')}</div>
          <div class="volt">${icon('CarBattery', 'm')}<span id="vVolt">-- V</span><span id="vBle"></span></div>
        </div>
        <div class="col">${vbtn('Vevor_Fan_Up', 'FanPlus', tr('vent_piu'), 'vFp')}${vbtn('Vevor_Fan_Down', 'FanMinus', tr('vent_meno'), 'vFm')}
          ${vbtn('Vevor_Fan_Sw', 'Fan', tr('ventola'), 'vFan2')}${vbtn('Vevor_Altitude_Sw', 'ImageFilterHdr', tr('altitudine'), 'vAlt')}</div>
      </div>`,
    info: `
      <div class="card" style="min-height:0;margin-bottom:12px"><div class="lbl">${tr('display_lcd')}</div><table>
        <tr><td>DCC Bluetooth</td><td data-onoff="dcc_ble_online">--</td></tr>
		<tr><td>BMS Bluetooth</td><td data-onoff="bms_state_online">--</td></tr>
        <tr><td>Vevor</td><td data-onoff="vevor_link">--</td></tr>
        <tr><td>Shelly 1 (${tr('rele_1')}, ${tr('rele_2')})</td><td data-onoff="shelly_1_online">--</td></tr>
        <tr><td>Shelly 2 (${tr('rele_3')})</td><td data-onoff="shelly_2_online">--</td></tr></table>
        <button class="btn" id="lcdReboot" style="margin-top:10px;min-height:48px;font-size:14px;color:var(--red)">${tr('riavvia')}</button></div>
      <div class="card" style="min-height:0;margin-bottom:12px"><div class="lbl">${tr('log_renogy')}</div><table>
        <tr><td>${tr('gen_oggi')}</td><td>${b('dcc_today_power_generation_wh', 0, ' Wh')}</td></tr>
        <tr><td>${tr('cons_oggi')}</td><td>${b('dcc_today_power_consumption_wh', 0, ' Wh')}</td></tr>
        <tr><td>${tr('gen_totale')}</td><td>${b('dcc_total_power_generation_kwh', 1, ' kWh')}</td></tr>
        <tr><td>${tr('carica_oggi')}</td><td>${b('dcc_today_charging_ah', 0, ' Ah')}</td></tr>
        <tr><td>${tr('scarica_oggi')}</td><td>${b('dcc_today_discharging_ah', 0, ' Ah')}</td></tr>
        <tr><td>${tr('max_carica')}</td><td>${b('dcc_today_max_charging_w', 0, ' W')}</td></tr>
        <tr><td>${tr('max_scarica')}</td><td>${b('dcc_today_max_discharging_w', 0, ' W')}</td></tr>
        <tr><td>${tr('batteria_servizi')}</td><td>${b('dcc_bs_volt', 1, ' V')} · ${b('dcc_bs_amps', 2, ' A')} · ${b('dcc_bs_percent', 0, ' %')}</td></tr>
        <tr><td>${tr('temp_batteria')}</td><td>${b('dcc_bs_temp', 1, ' °C')}</td></tr>
        <tr><td>${tr('temp_charger')}</td><td>${b('dcc_temp', 1, ' °C')}</td></tr>
        <tr><td>${tr('shunt_diff')}</td><td>${b('shunt_difference', 2, ' mV')}</td></tr>
      </table></div>`
  };
  const NAV = [['home', 'Home', 'Home'], ['bms', tr('batteria'), 'CarBattery'], ['rele', tr('rele'), 'PowerSocketDe'], ['vevor', 'Vevor', 'Fire'], ['info', tr('dettagli'), 'InformationOutline']];

  document.body.innerHTML = `<header><h1>${tr('titolo')}</h1><span class="pill" id="pill">${tr('connessione')}</span></header>
    <main>${Object.keys(PAGES).map((k) => `<section data-page="${k}">${PAGES[k]}</section>`).join('')}</main>
    <nav>${NAV.map(([k, l, i]) => `<button data-nav="${k}">${icon(i)}<span>${l}</span></button>`).join('')}</nav><div id="toast"></div>`;

  /* ---------- Navigazione ---------- */
  let page = 'home';
  function show(p) {
    if (!PAGES[p]) p = 'home';
    page = p;
    $$('section').forEach((s) => s.classList.toggle('on', s.dataset.page === p));
    $$('nav button').forEach((n) => n.classList.toggle('on', n.dataset.nav === (p === 'bmsstato' ? 'bms' : p)));
    if (location.hash !== '#' + p) history.replaceState(null, '', '#' + p);
    schedule();
  }
  $$('nav button').forEach((n) => n.addEventListener('click', () => show(n.dataset.nav)));

  /* ---------- Rendering ---------- */
  const VEVOR_COL = ['#60a5fa', '#fbbf24', '#fbbf24', '#fb923c', '#f87171', '#60a5fa'];
  let sse = false, sseSeen = false;

  function bindings() {
    $$('[data-k]').forEach((el) => {
      const s = S[el.dataset.k];
      let t = '--';
      if (s && typeof s.v === 'number' && isFinite(s.v)) t = s.v.toFixed(+el.dataset.d || 0) + (el.dataset.u || '');
      if (el.textContent !== t) el.textContent = t;
    });
    $$('[data-t]').forEach((el) => { const t = txt(el.dataset.t) || '--'; if (el.textContent !== t) el.textContent = t; });
    $$('[data-onoff]').forEach((el) => {
      const s = S[el.dataset.onoff];
      el.textContent = !s ? '--' : (on(el.dataset.onoff) ? tr('collegato') : tr('non_raggiungibile'));
      el.style.color = !s ? '' : (on(el.dataset.onoff) ? 'var(--green)' : 'var(--red)');
    });
    $$('[data-bar]').forEach((el) => { const v = num(el.dataset.bar); el.style.width = (isNaN(v) ? 0 : Math.max(0, Math.min(100, v))) + '%'; });
  }

  function pill() {
    const p = $('#pill');
    let c = 'pill', t;
    if (!sse) { c += ' bad'; t = sseSeen ? tr('display_perso') : tr('connessione'); }
    else { c += ' ok'; t = tr('live'); }
    p.className = c; p.textContent = t;
  }

  function relays() {
    $$('[data-sw]').forEach((el) => {
      const [n, , icOn, icOff, sh] = REL[+el.dataset.i];
      const k = n.toLowerCase(), isOn = on(k);
      const main = el.querySelector('.ic.main');
      main.firstElementChild.setAttribute('d', ICON[isOn ? icOn : icOff] || '');
      main.style.color = isOn ? 'var(--green)' : '';
      if (sh) {
        const onl = 'shelly_' + sh + '_online';
        el.classList.toggle('dim', !!S[onl] && !on(onl));
        const inp = el.querySelector('.inp'), act = on(k + '_input');
        inp.classList.toggle('act', act);
        inp.firstElementChild.firstElementChild.setAttribute('d', ICON[act ? 'ElectricSwitchClosed' : 'ElectricSwitch']);
      }
    });
  }

  function bms() {
    const alarm = on('bms_state_alarm');
    const e = $('#bmsErr');
    e.textContent = alarm ? tr('errore') + ': ' + (txt('bms_state_errors') || '--') : (txt('bms_state_errors') || tr('nessun_errore'));
    e.style.color = alarm ? 'var(--red)' : '';
    drawSpark();
  }

  // Sottopagina stato BMS (come sul display)
  function bmsStato() {
    const row = (valId, isOn, col, tOn, tOff) => {
      const lost = !!S.bms_link && !on('bms_link');   // nodo BMS non raggiungibile
      if (lost) isOn = false;
      const v = $('#' + valId); v.textContent = lost ? '--' : (isOn ? tOn : tOff);
      v.style.color = isOn ? col : '';
      v.closest('.st').querySelector('.ic').style.color = isOn ? col : '';
    };
    row('bsBalV', on('bms_state_balancing'), 'var(--blue)', tr('attivo'), tr('inattivo'));
    row('bsHeatV', on('bms_state_heating'), 'var(--orange)', tr('attivo'), tr('inattivo'));
    row('bsChgV', on('bms_state_charging'), 'var(--green)', 'ON', 'OFF');
    row('bsDisV', on('bms_state_discharging'), 'var(--amber)', 'ON', 'OFF');
    const t = (h, carica) => {
      if (isNaN(h)) return '--';
      if (h <= 0) return carica ? tr('completa') : '0 min';
      if (h >= 100) return '>99 h';
      const m = Math.round(h * 60);
      return Math.floor(m / 60) + 'h ' + String(m % 60).padStart(2, '0') + 'm';
    };
    $('#bsTchg').textContent = t(num('bms_remaining_charging_time'), true);
    $('#bsTdis').textContent = t(num('bms_remaining_discharging_time'), false);
  }

  function vevor() {
    const online = on('vevor_link');
    const ble = online && on('vevor_ble_online');
    const auto = on('vevor_auto_mode');
    const pw = num('vevor_power'), stt = num('vevor_state'), goal = num('vevor_goal');
    const powerOn = ble && pw === 1, cooling = ble && pw >= 2;
    let active = -1;
    if (ble) active = pw === 1 ? (stt >= 0 && stt < 6 ? stt : -1) : (pw === 0 ? 0 : 5);
    $$('#vChips .chip').forEach((c, i) => {
      c.classList.toggle('on', i === active);
      c.style.borderColor = i === active ? VEVOR_COL[i] : '';
    });
    const sub = $('#vSub');
    if (!online) { sub.textContent = tr('vv_no_link'); sub.style.color = 'var(--red)'; }
    else if (!ble) { sub.textContent = tr('vv_no_ble'); sub.style.color = 'var(--amber)'; }
    else { sub.textContent = (pw === 0 ? tr('spento') : pw === 1 ? tr('acceso') : tr('raffreddamento')) + ' · ' + (auto ? tr('automatico') : tr('manuale')); sub.style.color = ''; }
    const g = $('#vGoal');
    g.textContent = (!ble || isNaN(goal) || goal === 255) ? '--' : (auto ? goal + '°C' : String(goal));
    g.style.color = powerOn ? 'var(--orange)' : '';
    $('#vCap').textContent = auto ? tr('temp_richiesta') : tr('livello_manuale');
    const f1 = (v, d) => (!ble || isNaN(v)) ? '--' : v.toFixed(d) + '°C';
    $('#vRoom').textContent = f1(num('vevor_room_temp'), 1);
    $('#vShell').textContent = f1(num('vevor_shell_temp'), 0);
    const vv = num('vevor_voltage');
    $('#vVolt').textContent = (!ble || isNaN(vv)) ? '-- V' : vv.toFixed(1) + ' V';
    $('#vFan').textContent = (ble && !auto && !isNaN(goal) && goal !== 255) ? String(goal) : (ble ? 'auto' : '--');
    $('#vFan').previousElementSibling.style.color = powerOn ? 'var(--green)' : '';
    $('#vBle').innerHTML = icon(ble ? 'Bluetooth' : 'BluetoothOff', ble ? 'b' : 'r');
    const sw = (id, isOn, col) => { const el = $('#' + id); el.classList.toggle('on', isOn); el.style.borderColor = isOn ? col : ''; el.querySelector('.ic').style.color = isOn ? col : ''; };
    sw('vFire', powerOn || cooling, cooling ? 'var(--amber)' : 'var(--orange)');
    sw('vFan2', online && on('vevor_fan_switch'), 'var(--blue)');
    sw('vAlt', online && on('vevor_altitude'), 'var(--blue)');
    ['vTp', 'vTm'].forEach((id) => $('#' + id).classList.toggle('dim', !(ble && auto)));
    ['vFp', 'vFm'].forEach((id) => $('#' + id).classList.toggle('dim', !(ble && !auto)));
    $('#vMode span').textContent = auto ? tr('modo_auto') : tr('modo_man');
  }

  /* ---------- Sparkline (in sessione) ---------- */
  const hist = { ch: [], dis: [] };
  setInterval(() => {
    const c = num('bms_power_charging'), d = num('bms_power_discharging');
    if (isNaN(c) && isNaN(d)) return;
    hist.ch.push(isNaN(c) ? 0 : Math.max(0, c)); hist.dis.push(isNaN(d) ? 0 : Math.max(0, d));
    if (hist.ch.length > 180) { hist.ch.shift(); hist.dis.shift(); }
    if (page === 'bms') drawSpark();
  }, 10000);
  function drawSpark() {
    const el = $('#spark'); if (!el) return;
    const n = hist.ch.length; if (n < 2) { el.innerHTML = ''; return; }
    const mx = Math.max(50, ...hist.ch, ...hist.dis);
    const line = (a, col) => `<polyline fill="none" stroke="${col}" stroke-width="2" vector-effect="non-scaling-stroke" points="${a.map((v, i) => `${(i / 179 * 300).toFixed(1)},${(78 - v / mx * 74).toFixed(1)}`).join(' ')}"/>`;
    el.innerHTML = line(hist.ch, '#4ade80') + line(hist.dis, '#fbbf24');
  }

  /* ---------- Stato ---------- */
  let queued = false;
  function schedule() { if (queued) return; queued = true; requestAnimationFrame(render); }
  function render() {
    queued = false;
    bindings(); pill();
    if (page === 'rele') relays();
    if (page === 'bms') bms();
    if (page === 'bmsstato') bmsStato();
    if (page === 'vevor') vevor();
  }
  function handle(d) {
    if (!d || !d.id) return;
    const k = norm(d.id);
    let v = 'value' in d ? d.value : d.state;
    if (typeof v === 'string' && (v === 'ON' || v === 'OFF') && !('value' in d)) v = v === 'ON';
    S[k] = { v };
    schedule();
  }

  function connect() {
    const es = new EventSource('/events');
    es.addEventListener('open', () => { sse = true; sseSeen = true; schedule(); });
    es.addEventListener('error', () => { sse = false; schedule(); });
    es.addEventListener('state', (e) => { try { handle(JSON.parse(e.data)); } catch (_) { /* ignora */ } });
  }

  /* ---------- Eventi ---------- */
  document.addEventListener('click', (e) => {
    const go = e.target.closest('[data-go]');
    if (go) { show(go.dataset.go); return; }
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.cmd) {
      if (t.dataset.cmd === 'Vevor_Heat' && !confirm(tr('conf_vevor'))) return;
      press(t.dataset.cmd);
    } else if (t.dataset.sw) {
      send('switch', t.dataset.sw, 'toggle', tr('rele_ok'));
    } else if (t.dataset.bms) {
      // stacco carica/scarica: chiede conferma (la riattivazione no)
      const chg = t.dataset.bms === 'BMS Charging Toggle';
      const k = chg ? 'bms_state_charging' : 'bms_state_discharging';
      const giaStaccata = on('bms_link') && S[k] && !on(k);
      if (!giaStaccata && !confirm(tr(chg ? 'conferma_stacco_carica' : 'conferma_stacco_scarica'))) return;
      press(t.dataset.bms);
    }
    else if (t.id === 'bmsClear') { if (confirm(tr('conf_reset'))) press('BMS Reset Errori'); }
    else if (t.id === 'lcdReboot') { if (confirm(tr('conf_riavvio'))) press('Riavvia display', tr('riavvio_corso')); }
  });
  window.addEventListener('hashchange', () => show(location.hash.slice(1)));
  setInterval(schedule, 3000);

  show(location.hash.slice(1) || 'home');
  connect();
})();
