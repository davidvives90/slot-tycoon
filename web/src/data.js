// ===== DATOS: coches, clases, circuitos, campeonatos =====
var CLASSES = {
  // spd: ritmo de la clase. Las primeras van más despacio para aprender; las rápidas corren en circuitos más grandes
  KART: { name: 'Karting', grip: 4.9, brake: 3.6, price: 1500, upg: 80, spd: 0.66, kmh: 0.8 },
  CAM: { name: 'Camiones', grip: 3.7, brake: 2.8, price: 5200, upg: 300, spd: 0.72, kmh: 0.85 },
  RAID: { name: 'Rally Raid', grip: 4.3, brake: 3.0, price: 9000, upg: 520, spd: 0.78, kmh: 1.2 },
  CLA: { name: 'Clásicos', grip: 3.9, brake: 3.0, price: 1000, upg: 90, spd: 0.66, kmh: 1.3 },
  TUR: { name: 'Turismos', grip: 4.4, brake: 3.2, price: 3800, upg: 260, spd: 0.72, kmh: 1.3 },
  RAL: { name: 'Rally', grip: 4.6, brake: 3.3, price: 7000, upg: 450, spd: 0.78, kmh: 1.25 },
  GT:  { name: 'GT', grip: 5.2, brake: 3.5, price: 14000, upg: 850, spd: 0.85, kmh: 1.3 },
  PRO: { name: 'Prototipos', grip: 5.9, brake: 3.8, price: 26000, upg: 1500, spd: 0.91, kmh: 1.22, pw: 1.08, nerv: 1.3 },
  F:   { name: 'Fórmula', grip: 6.6, brake: 4.1, price: 46000, upg: 2600, spd: 0.96, kmh: 1.2 },
  // v6.15: dragsters — potencia brutal, ruedas traseras enormes; giran fatal
  DRAG: { name: 'Dragster', grip: 4.2, brake: 2.8, price: 38000, upg: 2200, spd: 0.98, kmh: 1.55, pw: 1.12, nerv: 1.25 }
};
var CLASS_ORDER = ['KART', 'CLA', 'TUR', 'CAM', 'RAL', 'RAID', 'GT', 'PRO', 'F', 'DRAG'];

// [nombre, año, clase, CV, kg, potencial(puntos de mejora máx), color1, color2]
var CAR_RAW = [
  ['Mini Cooper S', 1964, 'CLA', 76, 650, 24, '#c8102e', '#f4f4f4'],
  ['Fiat Abarth 695 SS', 1964, 'CLA', 38, 480, 26, '#f2f2f2', '#d71920'],
  ['Alpine A110 1600S', 1971, 'CLA', 138, 700, 18, '#1f5fbf', '#e8e8e8'],
  ['Lancia Fulvia HF 1600', 1970, 'CLA', 115, 850, 17, '#c62828', '#f5f5f5'],
  ['Ford Escort RS1600', 1972, 'CLA', 115, 870, 19, '#f5f5f5', '#1e4fa3'],
  ['Seat 124 Sport 1800', 1977, 'CLA', 118, 1000, 16, '#f3c300', '#c0392b'],
  ['BMW 2002 Turbo', 1973, 'CLA', 170, 1080, 14, '#f3f3f3', '#2a62c9'],
  ['Porsche 911 Carrera RS 2.7', 1973, 'CLA', 210, 975, 13, '#f6f6f6', '#2e7d32'],
  ['Renault 5 Turbo', 1980, 'CLA', 160, 970, 15, '#1d3f8a', '#e53935'],
  ['Volkswagen Golf GTI Mk1', 1976, 'CLA', 110, 810, 20, '#e8e8e8', '#c62828'],
  ['Peugeot 205 GTI 1.9', 1986, 'CLA', 130, 910, 18, '#b71c1c', '#222222'],
  ['Alfa Romeo Giulia GTA', 1965, 'CLA', 115, 745, 19, '#b0141c', '#f0f0f0'],

  ['Renault Clio Cup V', 2020, 'TUR', 200, 1090, 16, '#f7d000', '#1b1b1b'],
  ['Seat León Cup Racer', 2016, 'TUR', 330, 1110, 18, '#e5e5e5', '#d4202c'],
  ['Cupra León Competición', 2021, 'TUR', 340, 1265, 15, '#3b3b3b', '#c8813a'],
  ['Honda Civic Type R TCR', 2021, 'TUR', 350, 1265, 15, '#f2f2f2', '#d10f1f'],
  ['Hyundai i30 N TCR', 2018, 'TUR', 350, 1265, 16, '#1c3f94', '#f2f2f2'],
  ['Audi RS 3 LMS TCR', 2021, 'TUR', 340, 1180, 16, '#f1f1f1', '#cc0000'],
  ['Peugeot 308 TCR', 2018, 'TUR', 350, 1200, 14, '#1a1a1a', '#2f6fd6'],
  ['Lynk & Co 03 TCR', 2019, 'TUR', 350, 1265, 13, '#0e7ac4', '#f2f2f2'],
  ['Ford Sierra RS500 Cosworth', 1987, 'TUR', 500, 1100, 12, '#f2f2f2', '#1d4ea3'],
  ['BMW M3 E30 Gr.A', 1987, 'TUR', 300, 960, 20, '#f2f2f2', '#1f6fd1'],
  ['Mercedes 190E 2.5-16 Evo II', 1992, 'TUR', 373, 980, 17, '#c0c4c8', '#d32f2f'],
  ['Alfa Romeo 155 V6 TI', 1993, 'TUR', 420, 1060, 15, '#c8102e', '#f2f2f2'],
  ['Volvo 850 Estate BTCC', 1994, 'TUR', 290, 975, 18, '#f2f2f2', '#1f5bb3'],
  ['Opel Calibra V6 DTM', 1996, 'TUR', 500, 1040, 14, '#f2f2f2', '#f0b400'],

  ['Lancia Stratos HF', 1974, 'RAL', 280, 980, 19, '#f2f2f2', '#00843d'],
  ['Audi Quattro S1 E2', 1985, 'RAL', 530, 1090, 13, '#f2f2f2', '#d6001c'],
  ['Peugeot 205 T16 E2', 1985, 'RAL', 500, 910, 16, '#f2f2f2', '#1e57b8'],
  ['Lancia Delta S4', 1985, 'RAL', 480, 890, 17, '#f2f2f2', '#c8102e'],
  ['Ford RS200', 1986, 'RAL', 450, 1050, 15, '#f2f2f2', '#1d3f8a'],
  ['Lancia Delta HF Integrale', 1992, 'RAL', 295, 1200, 20, '#f2f2f2', '#d4202c'],
  ['Toyota Celica GT-Four ST185', 1993, 'RAL', 299, 1200, 18, '#f2f2f2', '#e30613'],
  ['Subaru Impreza WRC', 1998, 'RAL', 300, 1230, 19, '#1f3fa8', '#f5c400'],
  ['Mitsubishi Lancer Evo VI', 1999, 'RAL', 300, 1230, 18, '#f2f2f2', '#c8102e'],
  ['Citroën Xsara WRC', 2004, 'RAL', 315, 1230, 17, '#c8102e', '#f2f2f2'],
  ['Skoda Fabia RS Rally2', 2023, 'RAL', 290, 1230, 20, '#3a9f3a', '#f2f2f2'],
  ['Toyota GR Yaris Rally1', 2023, 'RAL', 500, 1260, 14, '#f2f2f2', '#d32f2f'],
  ['Hyundai i20 N Rally1', 2023, 'RAL', 500, 1260, 14, '#0b2a5c', '#e53935'],
  ['Ford Puma Rally1', 2023, 'RAL', 500, 1260, 13, '#1a1a1a', '#1a73e8'],

  ['Porsche 911 GT3 Cup (992)', 2021, 'GT', 510, 1260, 18, '#f2f2f2', '#c8102e'],
  ['Ferrari 488 Challenge Evo', 2020, 'GT', 670, 1310, 15, '#d40000', '#f5d400'],
  ['Lamborghini Huracán Super Trofeo Evo2', 2022, 'GT', 620, 1270, 16, '#9ccc00', '#1a1a1a'],
  ['Ferrari 296 GT3', 2023, 'GT', 600, 1250, 16, '#cc0000', '#f2f2f2'],
  ['Porsche 911 GT3 R (992)', 2023, 'GT', 565, 1250, 17, '#f2f2f2', '#2b2b2b'],
  ['Mercedes-AMG GT3 Evo', 2020, 'GT', 550, 1285, 16, '#c0c4c8', '#00a19b'],
  ['BMW M4 GT3', 2022, 'GT', 590, 1300, 15, '#1a1a1a', '#1c69d4'],
  ['Audi R8 LMS GT3 Evo II', 2022, 'GT', 585, 1235, 16, '#f2f2f2', '#bb0a30'],
  ['Aston Martin Vantage AMR GT3', 2019, 'GT', 535, 1245, 15, '#00665e', '#c6ff00'],
  ['McLaren 720S GT3 Evo', 2023, 'GT', 550, 1230, 17, '#ff8000', '#1a1a1a'],
  ['Lamborghini Huracán GT3 Evo2', 2023, 'GT', 565, 1240, 15, '#f2b300', '#1a1a1a'],
  ['Chevrolet Corvette C8.R', 2020, 'GT', 500, 1260, 16, '#f5c400', '#1a1a1a'],
  ['Ford GT GTE', 2016, 'GT', 500, 1250, 15, '#1d4ea3', '#f2f2f2'],
  ['Nissan GT-R Nismo GT3', 2018, 'GT', 550, 1300, 14, '#f2f2f2', '#c3002f'],
  ['Bentley Continental GT3', 2018, 'GT', 550, 1300, 13, '#0f5132', '#f2f2f2'],

  ['Ford GT40 Mk II', 1966, 'PRO', 485, 1200, 18, '#1a1a1a', '#f2f2f2'],
  ['Porsche 917K', 1970, 'PRO', 600, 800, 15, '#7fb2e5', '#ff7a00'],
  ['Ferrari 512 S', 1970, 'PRO', 550, 840, 16, '#d40000', '#f2f2f2'],
  ['Porsche 956', 1982, 'PRO', 620, 800, 17, '#f2f2f2', '#1d3f8a'],
  ['Jaguar XJR-9', 1988, 'PRO', 750, 850, 14, '#5a2a82', '#f2f2f2'],
  ['Sauber-Mercedes C9', 1989, 'PRO', 720, 905, 15, '#c0c4c8', '#1a1a1a'],
  ['Mazda 787B', 1991, 'PRO', 700, 830, 16, '#1fa34a', '#ff7a00'],
  ['Peugeot 905 Evo 1B', 1992, 'PRO', 670, 750, 17, '#1d3f8a', '#f2f2f2'],
  ['Audi R18 e-tron quattro', 2016, 'PRO', 1000, 875, 12, '#f2f2f2', '#d6001c'],
  ['Porsche 919 Hybrid', 2017, 'PRO', 900, 875, 13, '#f2f2f2', '#d6001c'],
  ['Toyota GR010 Hybrid', 2022, 'PRO', 680, 1040, 16, '#1a1a1a', '#d32f2f'],
  ['Ferrari 499P', 2023, 'PRO', 680, 1060, 16, '#d40000', '#f5d400'],
  ['Peugeot 9X8', 2023, 'PRO', 680, 1030, 15, '#2b2b2b', '#9ccc00'],
  ['Cadillac V-Series.R', 2023, 'PRO', 680, 1030, 15, '#f2f2f2', '#1a1a1a'],

  ['Ferrari 312T', 1975, 'F', 510, 575, 18, '#d40000', '#f2f2f2'],
  ['Lotus 79', 1978, 'F', 480, 575, 19, '#111111', '#c9a227'],
  ['McLaren MP4/4', 1988, 'F', 650, 540, 17, '#f2f2f2', '#d6001c'],
  ['Williams FW14B', 1992, 'F', 760, 505, 16, '#1d3f8a', '#f5c400'],
  ['Ferrari F2004', 2004, 'F', 900, 605, 15, '#d40000', '#f2f2f2'],
  ['Red Bull RB19', 2023, 'F', 1000, 798, 14, '#1b2a52', '#d6001c'],

  ['Mercedes-Benz 300 SL', 1954, 'CLA', 215, 1295, 15, '#c0c4c8', '#1a1a1a'],
  ['Porsche 550 Spyder', 1955, 'CLA', 110, 550, 20, '#e8e8e8', '#c8102e'],
  ['Jaguar XK120', 1950, 'CLA', 160, 1300, 17, '#1b5e20', '#f2f2f2'],
  ['Ferrari 250 GTO', 1962, 'CLA', 290, 1000, 12, '#d40000', '#f2f2f2'],

  ['Kart Rotax Max', 2020, 'KART', 30, 165, 22, '#ff7a00', '#1a1a1a'],
  ['Kart X30 Senior', 2020, 'KART', 30, 160, 21, '#1e88e5', '#f2f2f2'],
  ['Kart KZ2 125 cc', 2021, 'KART', 48, 175, 17, '#c8102e', '#f5c400'],
  ['Superkart 250 cc', 2019, 'KART', 90, 220, 14, '#111111', '#9ccc00'],

  ['MAN TGS ETRC', 2019, 'CAM', 1160, 5300, 15, '#f2f2f2', '#c8102e'],
  ['Mercedes-Benz Actros ETRC', 2019, 'CAM', 1160, 5400, 16, '#1a1a1a', '#c0c4c8'],
  ['Iveco Stralis ETRC', 2018, 'CAM', 1100, 5300, 17, '#1e57b8', '#f2f2f2'],
  ['Renault Trucks Premium ETRC', 2012, 'CAM', 1050, 5350, 18, '#f5c400', '#1a1a1a'],
  ['Freightliner Columbia ETRC', 2017, 'CAM', 1200, 5500, 14, '#2e7d32', '#f2f2f2'],

  ['Toyota GR DKR Hilux T1+', 2023, 'RAID', 400, 2000, 16, '#f2f2f2', '#d32f2f'],
  ['Audi RS Q e-tron', 2022, 'RAID', 390, 2100, 15, '#c0c4c8', '#bb0a30'],
  ['Mini JCW Buggy', 2021, 'RAID', 340, 1850, 18, '#1a1a1a', '#e53935'],
  ['Peugeot 3008 DKR Maxi', 2018, 'RAID', 340, 1950, 17, '#f2f2f2', '#1e57b8'],
  ['Ford Raptor T1+', 2024, 'RAID', 400, 2000, 15, '#1a1a1a', '#1a73e8'],
  ['Kamaz-Master 43509', 2020, 'RAID', 980, 8500, 19, '#1e57b8', '#e53935'],
  ['Iveco Powerstar Dakar', 2023, 'RAID', 1000, 9000, 18, '#f2f2f2', '#1e57b8'],
  // ---- 100 coches nuevos (v3.2) ----
  ['Austin-Healey 3000 Mk III', 1964, 'CLA', 150, 1150, 16, '#0d47a1', '#f2f2f2'],
  ['Jaguar E-Type Lightweight', 1963, 'CLA', 290, 1000, 13, '#1b5e20', '#f2f2f2'],
  ['Shelby Cobra 289', 1964, 'CLA', 280, 1050, 14, '#1d3f8a', '#f2f2f2'],
  ['Lotus Elan 26R', 1965, 'CLA', 160, 640, 18, '#f5c400', '#1b5e20'],
  ['Lotus Cortina Mk1', 1964, 'CLA', 145, 880, 17, '#f2f2f2', '#1b5e20'],
  ['Ford Mustang 289 Fastback', 1965, 'CLA', 270, 1300, 15, '#c8102e', '#f2f2f2'],
  ['Alfa Romeo TZ2', 1965, 'CLA', 170, 620, 16, '#b0141c', '#f2f2f2'],
  ['Renault 8 Gordini', 1966, 'CLA', 100, 850, 20, '#1e57b8', '#f2f2f2'],
  ['NSU TT', 1967, 'CLA', 85, 700, 21, '#f5c400', '#1a1a1a'],
  ['Datsun 240Z', 1971, 'CLA', 151, 1050, 18, '#c8102e', '#f2f2f2'],
  ['Opel Kadett GT/E', 1976, 'CLA', 115, 960, 19, '#f5c400', '#1a1a1a'],
  ['Volvo P1800', 1966, 'CLA', 115, 1100, 18, '#f2f2f2', '#1a1a1a'],
  ['Simca 1000 Rallye 2', 1972, 'CLA', 82, 770, 22, '#f2f2f2', '#d32f2f'],
  ['Alpine A310 V6', 1976, 'CLA', 150, 980, 17, '#ff7a00', '#1a1a1a'],
  ['Porsche 356 A Carrera', 1957, 'CLA', 100, 850, 19, '#c0c4c8', '#c8102e'],
  ['MG B GT', 1966, 'CLA', 95, 1090, 20, '#1b5e20', '#f2f2f2'],
  ['Toyota 2000GT', 1967, 'CLA', 150, 1120, 16, '#f2f2f2', '#1d3f8a'],
  ['BMW 3.0 CSL', 1973, 'CLA', 206, 1270, 16, '#f2f2f2', '#1e57b8'],
  ['Toyota Corolla AE86 Gr.A', 1986, 'TUR', 169, 950, 18, '#f2f2f2', '#1a1a1a'],
  ['Rover Vitesse Gr.A', 1985, 'TUR', 300, 1150, 15, '#1d3f8a', '#f2f2f2'],
  ['Nissan Skyline GT-R R32 Gr.A', 1990, 'TUR', 550, 1260, 14, '#1d3f8a', '#f2f2f2'],
  ['Audi V8 quattro DTM', 1990, 'TUR', 460, 1200, 14, '#c0c4c8', '#c8102e'],
  ['BMW M3 E36 STW', 1996, 'TUR', 300, 1040, 16, '#f2f2f2', '#1e57b8'],
  ['Audi A4 quattro STW', 1996, 'TUR', 300, 1040, 15, '#c0c4c8', '#c8102e'],
  ['Nissan Primera BTCC', 1999, 'TUR', 300, 975, 16, '#f2f2f2', '#d32f2f'],
  ['Honda Accord BTCC', 1997, 'TUR', 300, 975, 16, '#f2f2f2', '#1a1a1a'],
  ['Ford Mondeo BTCC', 2000, 'TUR', 300, 975, 16, '#1e57b8', '#f2f2f2'],
  ['Peugeot 406 STW', 1998, 'TUR', 300, 975, 16, '#1d3f8a', '#f2f2f2'],
  ['Alfa Romeo 156 GTA STW', 2002, 'TUR', 300, 1000, 15, '#b0141c', '#f2f2f2'],
  ['Chevrolet Cruze WTCC', 2012, 'TUR', 320, 1100, 15, '#f2f2f2', '#f5c400'],
  ['Citroën C-Elysée WTCC', 2014, 'TUR', 380, 1100, 14, '#f2f2f2', '#e53935'],
  ['Volkswagen Golf GTI TCR', 2018, 'TUR', 350, 1265, 16, '#1e57b8', '#f2f2f2'],
  ['Mercedes-AMG C 63 DTM', 2017, 'TUR', 500, 1115, 12, '#c0c4c8', '#1a1a1a'],
  ['Audi RS 5 DTM', 2019, 'TUR', 535, 1080, 11, '#f2f2f2', '#c8102e'],
  ['Fiat 131 Abarth', 1978, 'RAL', 224, 980, 17, '#1e57b8', '#f5c400'],
  ['Opel Ascona 400', 1982, 'RAL', 250, 1050, 17, '#f5c400', '#1a1a1a'],
  ['Opel Manta 400', 1983, 'RAL', 275, 1000, 16, '#f2f2f2', '#c8102e'],
  ['MG Metro 6R4', 1986, 'RAL', 410, 1000, 15, '#f2f2f2', '#1d3f8a'],
  ['Citroën BX 4TC', 1986, 'RAL', 380, 1150, 14, '#f2f2f2', '#d32f2f'],
  ['Ford Escort RS Cosworth', 1994, 'RAL', 300, 1230, 17, '#f2f2f2', '#1e57b8'],
  ['Ford Focus RS WRC', 2001, 'RAL', 300, 1230, 16, '#1d3f8a', '#f2f2f2'],
  ['Peugeot 206 WRC', 2000, 'RAL', 300, 1230, 17, '#f2f2f2', '#1e57b8'],
  ['Seat Córdoba WRC', 1999, 'RAL', 300, 1230, 15, '#f5c400', '#c8102e'],
  ['Citroën C4 WRC', 2008, 'RAL', 315, 1230, 17, '#c8102e', '#f2f2f2'],
  ['Volkswagen Polo R WRC', 2015, 'RAL', 318, 1200, 17, '#f2f2f2', '#1e57b8'],
  ['Toyota Yaris WRC', 2018, 'RAL', 380, 1190, 17, '#f2f2f2', '#d32f2f'],
  ['Subaru Legacy RS', 1993, 'RAL', 300, 1230, 17, '#1d3f8a', '#f5c400'],
  ['Škoda Octavia WRC', 1999, 'RAL', 300, 1230, 15, '#1b5e20', '#f2f2f2'],
  ['Ferrari F40 LM', 1996, 'GT', 578, 1100, 14, '#d40000', '#f2f2f2'],
  ['McLaren F1 GTR', 1995, 'GT', 552, 1050, 14, '#1a1a1a', '#f2f2f2'],
  ['Porsche 911 GT1', 1997, 'GT', 552, 1050, 15, '#f2f2f2', '#1a1a1a'],
  ['Mercedes-Benz CLK GTR', 1997, 'GT', 526, 1000, 13, '#c0c4c8', '#1a1a1a'],
  ['Lamborghini Diablo GTR', 2000, 'GT', 590, 1200, 13, '#f5c400', '#1a1a1a'],
  ['Dodge Viper GTS-R', 1998, 'GT', 650, 1250, 14, '#1e57b8', '#f2f2f2'],
  ['Ferrari 550 Maranello GTS', 2003, 'GT', 578, 1100, 14, '#d40000', '#f2f2f2'],
  ['Saleen S7-R', 2004, 'GT', 600, 1150, 14, '#f2f2f2', '#1a1a1a'],
  ['Maserati MC12 GT1', 2005, 'GT', 605, 1150, 13, '#f2f2f2', '#1e57b8'],
  ['Aston Martin DBR9', 2005, 'GT', 578, 1100, 14, '#00664a', '#f2f2f2'],
  ['Porsche 911 RSR (991)', 2017, 'GT', 515, 1245, 15, '#f2f2f2', '#c8102e'],
  ['Lexus RC F GT3', 2017, 'GT', 501, 1300, 15, '#f2f2f2', '#ff7a00'],
  ['Honda NSX GT3 Evo', 2019, 'GT', 500, 1250, 15, '#f2f2f2', '#d32f2f'],
  ['Ferrari 458 Italia GT2', 2011, 'GT', 479, 1245, 15, '#d40000', '#f2f2f2'],
  ['Audi R8 LMS Ultra', 2012, 'GT', 580, 1300, 14, '#f2f2f2', '#c8102e'],
  ['Mercedes-Benz SLS AMG GT3', 2011, 'GT', 600, 1300, 14, '#c0c4c8', '#1a1a1a'],
  ['Ford GT40 Mk IV', 1967, 'PRO', 500, 1000, 16, '#c8102e', '#f2f2f2'],
  ['Ferrari 330 P4', 1967, 'PRO', 450, 800, 16, '#d40000', '#f2f2f2'],
  ['Porsche 908/3', 1970, 'PRO', 370, 545, 17, '#f2f2f2', '#1d3f8a'],
  ['Matra-Simca MS670', 1972, 'PRO', 450, 650, 16, '#1e57b8', '#f2f2f2'],
  ['Lancia LC2', 1983, 'PRO', 700, 850, 14, '#f2f2f2', '#1d3f8a'],
  ['Porsche 962C', 1986, 'PRO', 700, 850, 16, '#f2f2f2', '#1d3f8a'],
  ['Toyota TS020 GT-One', 1998, 'PRO', 600, 900, 14, '#f2f2f2', '#d32f2f'],
  ['BMW V12 LMR', 1999, 'PRO', 580, 900, 15, '#f2f2f2', '#1e57b8'],
  ['Audi R8 LMP', 2000, 'PRO', 610, 900, 16, '#c0c4c8', '#c8102e'],
  ['Peugeot 908 HDi FAP', 2007, 'PRO', 700, 925, 14, '#1a1a1a', '#f2f2f2'],
  ['Audi R10 TDI', 2006, 'PRO', 650, 925, 15, '#c0c4c8', '#1a1a1a'],
  ['Porsche 963', 2023, 'PRO', 680, 1030, 13, '#f2f2f2', '#d32f2f'],
  ['Lotus 49', 1967, 'F', 410, 500, 19, '#1b5e20', '#f5c400'],
  ['Brabham BT46B', 1978, 'F', 520, 595, 16, '#f2f2f2', '#d40000'],
  ['Tyrrell P34', 1976, 'F', 500, 595, 16, '#1d3f8a', '#f2f2f2'],
  ['Renault RE40', 1983, 'F', 750, 540, 15, '#f5c400', '#1a1a1a'],
  ['McLaren MP4/2 TAG', 1984, 'F', 800, 540, 16, '#f2f2f2', '#d6001c'],
  ['Lotus 97T', 1985, 'F', 837, 540, 15, '#1a1a1a', '#c9a227'],
  ['Benetton B194', 1994, 'F', 740, 505, 16, '#1e57b8', '#3fae49'],
  ['Williams FW18', 1996, 'F', 750, 600, 16, '#1d3f8a', '#f2f2f2'],
  ['McLaren MP4-13', 1998, 'F', 780, 600, 16, '#c0c4c8', '#1a1a1a'],
  ['Brawn BGP 001', 2009, 'F', 750, 605, 16, '#f2f2f2', '#c6ff00'],
  ['Mercedes W11', 2020, 'F', 1000, 746, 14, '#1a1a1a', '#00a19b'],
  ['Ferrari SF-24', 2024, 'F', 1000, 798, 14, '#d40000', '#f5c400'],
  ['Kart Mini 60 cc', 2020, 'KART', 11, 110, 24, '#f5c400', '#1e57b8'],
  ['Kart OK Senior', 2021, 'KART', 40, 150, 19, '#1a1a1a', '#ff7a00'],
  ['Scania R ETRC', 2021, 'CAM', 1160, 5300, 15, '#1d3f8a', '#f2f2f2'],
  ['Volvo FH ETRC', 2020, 'CAM', 1160, 5350, 16, '#f2f2f2', '#1e57b8'],
  ['DAF XF ETRC', 2019, 'CAM', 1100, 5400, 16, '#c8102e', '#f2f2f2'],
  ['Pegaso Troner Racing', 1990, 'CAM', 900, 5600, 18, '#f2f2f2', '#1d3f8a'],
  ['Mitsubishi Pajero Evo', 2002, 'RAID', 280, 1950, 17, '#f2f2f2', '#c8102e'],
  ['Volkswagen Race Touareg 3', 2011, 'RAID', 310, 1850, 16, '#1d3f8a', '#f2f2f2'],
  ['Peugeot 405 T16 Grand Raid', 1989, 'RAID', 400, 1200, 15, '#f2f2f2', '#1e57b8'],
  ['Citroën ZX Rallye Raid', 1994, 'RAID', 300, 1500, 16, '#f2f2f2', '#d32f2f'],
  ['Bowler Wildcat', 2007, 'RAID', 300, 1500, 18, '#1a1a1a', '#f5c400'],
  ['Tatra 815 Dakar', 1999, 'RAID', 969, 9000, 18, '#1e57b8', '#f5c400']
];

// v6.15: dragsters (al final para no mover los números de los demás coches)
CAR_RAW.push(
  ['Top Fuel Dragster', 2024, 'DRAG', 11000, 1050, 12, '#d32f2f', '#f5f5f5'],
  ['Nitro Rail clásico', 1972, 'DRAG', 2500, 820, 18, '#1a1a1a', '#f5c400'],
  ['Top Alcohol Dragster', 2020, 'DRAG', 3600, 920, 16, '#1565c0', '#ffffff'],
  ['Super Comp Rail', 2018, 'DRAG', 1250, 760, 22, '#2e7d32', '#f5f5f5'],
  ['Pro Mod Rail', 2019, 'DRAG', 4600, 1000, 15, '#6a1b9a', '#ffd54f'],
  ['Jet Dragster Afterburner', 2015, 'DRAG', 6000, 1000, 14, '#ff6f00', '#212121'],
  ['Junior Dragster', 2022, 'DRAG', 820, 520, 25, '#00acc1', '#ffffff'],
  ['Fuel Altered Hemi', 1975, 'DRAG', 3000, 860, 17, '#c62828', '#212121']
);
var CARS = CAR_RAW.map(function (r, i) {
  return { id: i, name: r[0], year: r[1], cls: r[2], cv: r[3], kg: r[4], pot: r[5], c1: r[6], c2: r[7] };
});
(function () {
  // precio según clase, relación peso/potencia y potencial
  CLASS_ORDER.forEach(function (c) {
    var list = CARS.filter(function (k) { return k.cls === c; });
    var pws = list.map(function (k) { return k.cv / k.kg; });
    var mn = Math.min.apply(null, pws), mx = Math.max.apply(null, pws);
    list.forEach(function (k) {
      var n = mx > mn ? (k.cv / k.kg - mn) / (mx - mn) : 0.5;
      var p = CLASSES[c].price * (0.75 + 0.9 * n) * (1 + (k.pot - 15) / 35);
      k.price = Math.round(p / 50) * 50;
    });
  });
})();

// Mejoras: 6 componentes, 5 niveles cada uno. El potencial limita el total de niveles.
var UPGRADES = [
  { id: 'mot', name: 'Motor', desc: 'Más velocidad punta y empuje', w: 1.3 },
  { id: 'mag', name: 'Imán', desc: 'Más agarre magnético en curva', w: 1.2 },
  { id: 'tyr', name: 'Neumáticos', desc: 'Agarre y tracción', w: 0.9 },
  { id: 'tra', name: 'Piñón / corona', desc: 'Aceleración a la salida de curva', w: 1.0 },
  { id: 'cha', name: 'Chasis ligero', desc: 'Frenada, aceleración y algo de agarre', w: 1.1 },
  { id: 'gui', name: 'Guía y trencillas', desc: 'Aguanta más derrape antes de salirse', w: 0.8 }
];
var UPG_MAX = 5;


// ===== Piezas tipo Scalextric (escala del juego, 4 carriles) =====
// Rectas: estándar, media, cuarto. Curvas por radio: R1 (horquilla), R2, R3, R4.
var ST = 0.62, HS = 0.31, QS = 0.155;
var R1 = 0.3, R2 = 0.45, R3 = 0.62, R4 = 0.8;

// ===== Circuitos =====
// Segmentos: ['S', largo] recta (null = se calcula para cerrar), ['T', grados (+izq,-der), radio]
var TRACKS = [
  { id: 'ovalo', name: 'Óvalo del Garaje', segs: [['S', 2.8], ['T', 180, 0.48], ['S', 2.8], ['T', 180, 0.48]] },
  { id: 'judia', name: 'La Judía', segs: [['S', 2.0], ['T', 120, 0.5], ['T', -60, 0.6], ['T', 120, 0.5], ['S', 2.0], ['T', 120, 0.5], ['T', -60, 0.6], ['T', 120, 0.5]] },
  { id: 'herradura', name: 'La Herradura', segs: [['S', null], ['T', 90, 0.5], ['S', 0.8], ['T', 90, 0.5], ['S', 0.6], ['T', 90, 0.45], ['T', -180, 0.45], ['T', 90, 0.45], ['S', 0.6], ['T', 90, 0.5], ['S', null], ['T', 90, 0.5]] },
  { id: 'salon', name: 'Chicane del Salón', segs: [['S', null], ['T', 180, 0.55], ['S', 0.9], ['T', -45, 0.5], ['T', 45, 0.5], ['S', 0.6], ['T', 45, 0.5], ['T', -45, 0.5], ['S', 0.4], ['T', 180, 0.55]] },
  { id: 'desvan', name: 'Rizo del Desván', segs: [['S', 2.8], ['T', 90, 0.45], ['S', 1.4], ['T', 90, 0.45], ['S', 0.5], ['T', 90, 0.6], ['T', -90, 0.45], ['T', -90, 0.45], ['T', 90, 0.6], ['S', 0.5], ['T', 90, 0.45], ['S', null], ['T', 90, 0.45], ['S', null]] },
  { id: 'mesa', name: 'Gran Premio Mesa Grande', segs: [['S', 3.6], ['T', 90, 0.6], ['S', 0.4], ['T', 90, 0.42], ['S', 1.6], ['T', -90, 0.5], ['S', 0.6], ['T', 90, 0.42], ['S', 1.5], ['T', 90, 0.5], ['S', null], ['T', -45, 0.7], ['T', 45, 0.7], ['T', 90, 0.6], ['S', null]] },
  { id: 'serpiente', name: 'La Serpiente', segs: [['S', null], ['T', 180, 0.5], ['S', 1.0], ['T', -90, 0.45], ['T', 90, 0.45], ['T', 90, 0.45], ['T', -90, 0.45], ['S', 1.0], ['T', 180, 0.5], ['S', 0.5], ['T', -30, 0.6], ['T', 60, 0.6], ['T', -30, 0.6], ['S', 0.3]] },
  { id: 'anillo', name: 'Anillo Técnico', segs: [['S', 4.0], ['T', 90, 0.55], ['S', 0.6], ['T', 90, 0.4], ['T', -90, 0.4], ['S', 0.5], ['T', 90, 0.4], ['S', null], ['T', -30, 0.6], ['T', 60, 0.6], ['T', -30, 0.6], ['S', 0.6], ['T', 90, 0.6], ['S', null], ['T', 90, 0.6]] },
  { id: 'monza', name: 'Óvalo Rápido', segs: [['S', 4.6], ['T', 180, 0.85], ['S', 4.6], ['T', 180, 0.85]] },
  { id: 'ocho', name: 'Ocho del Abuelo', segs: [['S', null], ['T', 270, 0.78], ['S', null, { bridge: true }], ['T', -270, 0.78]] }, // v6.20: con puente, sin cruce a nivel
  { id: 'pasillo', name: 'Circuito del Pasillo', segs: [['S', 4.5], ['T', 180, 0.45], ['S', 1.2], ['T', -90, 0.45], ['T', 90, 0.45], ['S', null], ['T', 180, 0.9]] },
  { id: 'cisne', name: 'Cuello de Cisne', segs: [['S', 3], ['T', 90, 0.5], ['T', -90, 0.5], ['S', 1], ['T', 90, 0.5], ['T', 90, 0.5], ['S', null], ['T', 90, 0.6], ['S', null], ['T', 90, 0.6]] },
  { id: 'horquilla', name: 'Horquilla del Desván', segs: [['S', null], ['T', 180, R3], ['S', HS], ['T', 45, R2], ['S', null], ['T', -45, R2], ['S', 2 * ST, { merge: true }], ['T', 180, R1]] },
  { id: 'puente8', name: 'Ocho con Puente', segs: [['S', null], ['T', 270, R3], ['S', null, { bridge: true }], ['T', -270, R3]] },
  { id: 'peralte', name: 'Óvalo Peraltado', segs: [['S', null], ['T', 180, R3, { bank: true }], ['S', ST], ['T', -40, R2], ['T', 80, R1], ['T', -40, R2], ['S', ST], ['T', 180, R3, { bank: true }]] },
  { id: 'nieve', name: 'Curva de Nieve', segs: [['S', null], ['T', 90, R2], ['S', null], ['T', 90, R4, { slip: true }], ['S', HS], ['T', -30, R2, { skid: true }], ['T', 60, R2, { skid: true }], ['T', -30, R2, { skid: true }], ['S', ST], ['T', 90, R2], ['S', ST], ['T', 90, R2]] },
  { id: 'salto', name: 'Rally del Salto', segs: [['S', 2 * ST], ['S', ST, { hump: true }], ['S', null], ['T', 90, R2], ['S', ST], ['T', 90, R1], ['T', -90, R1], ['T', 90, R2], ['S', 3 * ST], ['T', 90, R3], ['S', null], ['T', 90, R3]] },
  { id: 'embudo', name: 'El Embudo', segs: [['S', ST], ['S', 2 * ST, { merge: true }], ['S', null], ['T', 90, R3], ['S', null], ['T', 90, R2], ['S', 3 * ST], ['T', -90, R1], ['T', 90, R1], ['S', ST], ['T', 90, R2], ['S', 2 * ST], ['T', 90, R3]] },
  { id: 'montana', name: 'Montaña Rusa', segs: [['S', null], ['T', 270, R3, { bank: true }], ['S', null, { bridge: true }], ['T', -270, R2]] }, // v6.20: sin cruce a nivel
  { id: 'granpremio', name: 'Gran Premio Scalextric', segs: [['S', 2 * ST], ['S', 2 * ST, { merge: true }], ['S', ST, { hump: true }], ['S', null], ['T', 180, R3, { bank: true }], ['S', 3 * ST], ['T', -30, R2, { skid: true }], ['T', 60, R2, { skid: true }], ['T', -30, R2, { skid: true }], ['S', 2 * ST], ['T', 90, R1], ['S', null], ['T', 90, R3, { slip: true }]] },
  { id: 'superoval', name: 'Superóvalo', type: 'vel', segs: [['S', 7 * ST], ['T', 180, R4, { bank: true }], ['S', 7 * ST], ['T', 180, R4, { bank: true }]] },
  { id: 'trioval', name: 'Tri-óvalo', type: 'vel', segs: [['S', 4 * ST], ['T', 120, R4, { bank: true }], ['S', 4 * ST], ['T', 120, R4, { bank: true }], ['S', 4 * ST], ['T', 120, R4, { bank: true }]] },
  { id: 'autodromo', name: 'Autódromo', type: 'vel', segs: [['S', 5 * ST], ['T', 90, R4], ['S', null], ['T', 90, R3], ['S', 2 * ST], ['T', -45, R4], ['T', 45, R4], ['S', null], ['T', 90, R4], ['S', ST], ['T', 90, R3]] },
  { id: 'tobogan', name: 'El Tobogán', type: 'ral', segs: [['S', ST], ['S', ST, { hump: true }], ['S', ST], ['S', ST, { hump: true }], ['S', null], ['T', 90, R2, { slip: true }], ['S', null], ['T', 90, R2], ['S', 2 * ST], ['T', -30, R2, { skid: true }], ['T', 60, R2, { skid: true }], ['T', -30, R2, { skid: true }], ['S', ST], ['T', 90, R3], ['S', ST, { hump: true }], ['T', 90, R2]] },
  { id: 'safari', name: 'Safari Nevado', type: 'ral', segs: [['S', 2 * ST], ['S', ST, { hump: true }], ['S', null], ['T', 180, R2, { slip: true }], ['S', ST], ['T', -90, R1], ['T', 90, R2, { skid: true }], ['S', 2 * ST], ['T', 90, R2], ['S', null], ['T', 90, R3]] },
  { id: 'laberinto', name: 'El Laberinto', type: 'tec', segs: [['S', null], ['T', 90, R2], ['S', 2 * ST], ['T', 180, R1], ['S', ST], ['T', -180, R1], ['S', ST], ['T', 180, R1], ['S', null], ['T', 90, R2]] },
  { id: 'montecarlo', name: 'Montecarlo', type: 'tec', segs: [['S', ST], ['S', 2 * ST, { merge: true }], ['S', null], ['T', 90, R2], ['S', HS], ['T', 90, R1], ['T', -90, R1], ['T', 90, R2], ['S', 2 * ST], ['T', -45, R2], ['T', 90, R2], ['T', -45, R2], ['S', ST], ['T', 90, R1], ['S', null], ['T', 90, R2]] },
  // ----- Circuitos digitales (2 carriles con cambios de carril) -----
  { id: 'd_sierra', name: 'Sierra Digital', digital: true, segs: [['S', ST], ['S', ST, { changer: true }], ['S', null], ['T', 90, R3], ['T', -90, R2], ['T', 90, R2], ['S', null], ['T', 90, R3], ['S', ST, { changer: true }], ['S', ST], ['T', 45, R2], ['T', -90, R1], ['T', 45, R2], ['S', ST], ['T', 90, R3], ['S', 2 * ST], ['T', 90, R3]] },
  { id: 'd_ciudad', name: 'Circuito Urbano', digital: true, segs: [['S', ST, { changer: true }], ['S', ST, { changer: true }], ['S', null], ['T', 90, R2], ['S', ST], ['T', -90, R1], ['S', ST], ['T', 90, R1], ['S', null], ['T', 90, R2], ['S', ST, { changer: true }], ['S', 2 * ST], ['T', 90, R2], ['S', ST], ['T', -90, R1], ['S', HS], ['T', 90, R1], ['S', ST], ['T', 90, R2]] },
  { id: 'd_serpentin', name: 'Serpentín del Desván', digital: true, segs: [['S', ST], ['S', ST, { changer: true }], ['S', null], ['T', 90, R2], ['S', ST, { changer: true }], ['T', 90, R2], ['S', ST, { changer: true }], ['T', 90, R1], ['S', ST], ['T', -180, R1], ['S', ST], ['T', 180, R1], ['S', null], ['T', 90, R2]] },
  { id: 'd_gran', name: 'Gran Premio Digital', digital: true, segs: [['S', ST, { changer: true }], ['S', ST, { changer: true }], ['S', ST, { changer: true }], ['S', null], ['T', 90, R3], ['S', ST, { changer: true }], ['T', 90, R3], ['S', ST, { changer: true }], ['S', ST, { changer: true }], ['T', -45, R2], ['T', 90, R2], ['T', -45, R2], ['S', ST, { changer: true }], ['S', ST], ['T', 90, R2], ['S', ST, { changer: true }], ['S', null], ['T', 90, R2]] },
  { id: 'd_ocho', name: 'Ocho Digital', digital: true, segs: [['S', null], ['T', 135, R3], ['S', ST, { changer: true }], ['T', 135, R3], ['S', null, { bridge: true }], ['T', -135, R3], ['S', ST, { changer: true }], ['T', -135, R3]] },
  { id: 'd_costa', name: 'Costa Azul', digital: true, segs: [['S', 2 * ST], ['S', ST, { changer: true }], ['S', null], ['T', 90, R4], ['T', 45, R4], ['S', ST, { changer: true }], ['S', null], ['T', 45, R4], ['S', 2 * ST], ['T', -30, R3], ['T', 60, R3], ['T', -30, R3], ['S', ST, { changer: true }], ['T', 90, R4, { bank: true }], ['S', ST], ['T', 90, R4, { bank: true }]] },
  { id: 'dakar', name: 'Dunas del Dakar', type: 'ral', segs: [['S', ST], ['S', ST, { hump: true }], ['S', ST, { mud: true }], ['S', null], ['T', 90, R3, { mud: true }], ['S', null], ['T', 90, R2], ['S', ST, { hump: true }], ['S', ST], ['T', -45, R2, { mud: true }], ['T', 90, R2, { mud: true }], ['T', -45, R2, { mud: true }], ['S', ST], ['T', 90, R2], ['S', ST, { mud: true }], ['T', 90, R3]] },
  { id: 'baja', name: 'Baja Aragón', type: 'ral', segs: [['S', 2 * ST], ['S', ST, { mud: true }], ['S', null], ['T', 180, R2, { mud: true }], ['S', ST], ['T', -90, R1], ['T', 90, R2, { slip: true }], ['S', 2 * ST, { hump: true }], ['T', 90, R2], ['S', null], ['T', 90, R3, { mud: true }]] },
  { id: 'kartodromo', name: 'Kartódromo', type: 'tec', segs: [['S', null], ['T', 90, R2], ['S', null], ['T', 180, R1], ['S', HS], ['T', -180, R1], ['S', HS], ['T', 90, R1], ['S', 2 * ST], ['T', -90, R1], ['T', 90, R2], ['S', ST], ['T', 90, R2], ['S', 2 * ST], ['T', 90, R2]] },
  { id: 'd_curvas', name: 'Curvas Digitales', digital: true, segs: [['S', ST, { changer: true }], ['S', null], ['T', 90, R3, { changer: true }], ['S', ST], ['T', 90, R3], ['S', ST, { changer: true }], ['T', -45, R2], ['T', 90, R2, { changer: true }], ['T', -45, R2], ['S', 2 * ST], ['T', 90, R3, { changer: true }], ['S', null], ['T', 90, R3]] },
  { id: 'nordschleife', name: 'Infierno Verde', segs: [['S', 2.4], ['T', 90, 0.45], ['T', -90, 0.6], ['S', 0.6], ['T', 90, 0.5], ['T', 90, 0.5], ['S', 3.9], ['T', -90, 0.45], ['T', 180, 0.45], ['S', 0.5], ['T', 45, 0.6], ['T', -45, 0.6], ['S', null], ['T', 90, 0.5], ['S', null]] }
];

// ===== Campeonatos =====
// req: campeonato en el que hay que acabar en el podio para desbloquear.
// cls: clase permitida, model: id de coche (monomarca). lvl: fracción de potencial que usan los rivales.
// skill: precisión de la IA (1 = al límite de agarre). prize: premio al 1º por carrera. bonus: premio al campeón.
var CHAMPS = [
  { id: 'ini', name: 'Copa Iniciación', cls: 'CLA', req: null, fee: 0, tracks: ['horquilla@1.43', 'ocho@1.16', 'judia@1.12', 'herradura@0.72', 'salon'], laps: 6, lvl: 0.15, skill: 0.89, prize: 450, bonus: 1200 },
  { id: 'mini', name: 'Trofeo Mini Cooper', model: 0, req: 'ini', fee: 250, tracks: ['judia@1.31', 'puente8@1.71', 'ocho@1.37', 'salto@1.18', 'desvan@0.77', 'herradura@0.87'], laps: 7, lvl: 0.55, skill: 0.93, prize: 650, bonus: 2500 },
  { id: 'clapro', name: 'Clásicos Pro', cls: 'CLA', req: 'ini', fee: 400, tracks: ['herradura@0.83', 'pasillo@0.86', 'desvan@0.74', 'serpiente@0.77', 'embudo', 'mesa@0.66'], laps: 7, lvl: 0.6, skill: 0.94, prize: 900, bonus: 3500 },
  { id: 'cla_sm', name: 'Clásicos Sin Imán', cls: 'CLA', noMag: true, req: 'clapro', fee: 700, tracks: ['ovalo@1.29', 'judia@0.84', 'nieve@0.88', 'ocho@0.84', 'salon@0.79'], laps: 6, lvl: 0.6, skill: 0.93, prize: 1200, bonus: 4200 },
  { id: 'clio', name: 'Copa Clio', model: 12, req: 'clapro', fee: 900, tracks: ['judia@1.72', 'montana@2.39', 'desvan', 'anillo@0.91', 'salon@1.57'], laps: 7, lvl: 0.45, skill: 0.93, prize: 1500, bonus: 5000 },
  { id: 'tcr', name: 'Turismos TCR', cls: 'TUR', req: 'clapro', fee: 1200, tracks: ['salon@1.62', 'pasillo@1.20', 'mesa', 'salto@1.62', 'desvan', 'anillo'], laps: 7, lvl: 0.4, skill: 0.93, prize: 1900, bonus: 6500 },
  { id: 'leon', name: 'Copa León', model: 13, req: 'tcr', fee: 1600, tracks: ['herradura@1.29', 'embudo@1.47', 'anillo', 'mesa', 'serpiente@1.21'], laps: 8, lvl: 0.6, skill: 0.95, prize: 2400, bonus: 8000 },
  { id: 'dtm', name: 'DTM Leyendas', cls: 'TUR', req: 'tcr', fee: 2200, tracks: ['mesa', 'cisne@1.16', 'nordschleife', 'granpremio@1.49', 'serpiente@1.21', 'monza@1.42'], laps: 8, lvl: 0.7, skill: 0.95, prize: 3000, bonus: 11000 },
  { id: 'tur_sm', name: 'Turismos Sin Imán', cls: 'TUR', noMag: true, req: 'dtm', fee: 3000, tracks: ['herradura@0.85', 'nieve@1.42', 'ocho@1.30', 'salon@1.25', 'judia@1.33'], laps: 7, lvl: 0.7, skill: 0.95, prize: 4300, bonus: 15000 },
  { id: 'grb', name: 'Rally Grupo B', cls: 'RAL', req: 'dtm', fee: 3200, tracks: ['desvan@1.41', 'salto@2.12', 'nordschleife@1.12', 'anillo@1.26', 'nieve@2.50'], laps: 7, lvl: 0.5, skill: 0.94, prize: 4200, bonus: 14000 },
  { id: 'wrc', name: 'Rally Élite', cls: 'RAL', req: 'grb', fee: 4500, tracks: ['nordschleife@1.19', 'salto@2.21', 'mesa@1.33', 'nieve@2.64', 'anillo@1.33', 'serpiente@1.63'], laps: 8, lvl: 0.75, skill: 0.96, prize: 5600, bonus: 20000 },
  { id: 'gtopen', name: 'GT Open', cls: 'GT', req: 'wrc', fee: 7000, tracks: ['mesa@1.81', 'cisne@1.93', 'anillo@1.81', 'monza@2.15', 'granpremio@2.57', 'nordschleife@1.63'], laps: 8, lvl: 0.5, skill: 0.95, prize: 8500, bonus: 30000 },
  { id: 'gt_sm', name: 'GT Sin Imán', cls: 'GT', noMag: true, req: 'gtopen', fee: 10000, tracks: ['salon@2.35', 'embudo@2.01', 'herradura@1.69', 'pasillo@1.76'], laps: 8, lvl: 0.75, skill: 0.96, prize: 13000, bonus: 45000 },
  { id: 'carrera', name: 'Porsche Carrera Cup', model: 40, req: 'gtopen', fee: 8000, tracks: ['anillo@1.87', 'granpremio@2.62', 'nordschleife@1.69', 'mesa@1.87', 'serpiente@2.36'], laps: 8, lvl: 0.7, skill: 0.96, prize: 9500, bonus: 34000 },
  { id: 'ferrari', name: 'Ferrari Challenge', model: 41, req: 'gtopen', fee: 9000, tracks: ['monza@2.21', 'embudo@2.66', 'mesa@1.88', 'anillo@1.88', 'nordschleife@1.69'], laps: 8, lvl: 0.7, skill: 0.96, prize: 10500, bonus: 38000 },
  { id: 'lambo', name: 'Lamborghini Super Trofeo', model: 42, req: 'gtopen', fee: 9000, tracks: ['nordschleife@1.68', 'serpiente@2.32', 'granpremio@2.64', 'anillo@1.87', 'monza@2.19'], laps: 8, lvl: 0.75, skill: 0.965, prize: 10500, bonus: 38000 },
  { id: 'gtwc', name: 'GT Challenge', cls: 'GT', req: 'gtopen', fee: 12000, tracks: ['nordschleife@1.72', 'monza@2.21', 'mesa@1.90', 'anillo@1.90', 'serpiente@2.39'], laps: 12, tank: 7, lvl: 0.85, skill: 0.97, prize: 14000, bonus: 50000 },
  { id: 'lemans', name: 'Leyendas de Le Mans', cls: 'PRO', req: 'gtwc', fee: 18000, tracks: ['monza@2.98', 'mesa@2.60', 'nordschleife@2.40', 'anillo@2.64', 'granpremio@3.45'], laps: 12, tank: 7, lvl: 0.6, skill: 0.96, prize: 22000, bonus: 80000 },
  { id: 'pro_sm', name: 'Leyendas Sin Imán', cls: 'PRO', noMag: true, req: 'lemans', fee: 22000, tracks: ['herradura@2.55', 'embudo@2.85', 'judia@3.45', 'salon@3.16'], laps: 8, lvl: 0.7, skill: 0.965, prize: 30000, bonus: 100000 },
  { id: 'wec', name: 'Hypercar Resistencia', cls: 'PRO', req: 'lemans', fee: 26000, tracks: ['nordschleife@2.53', 'pasillo@3.15', 'monza@3.12', 'anillo@2.77', 'mesa@2.73', 'serpiente@3.45'], laps: 14, tank: 8, lvl: 0.85, skill: 0.97, prize: 30000, bonus: 110000 },
  { id: 'fclas', name: 'Fórmula Clásica', cls: 'F', req: 'wec', fee: 35000, tracks: ['monza@3.43', 'anillo@2.93', 'nordschleife@2.84', 'mesa@2.96'], laps: 10, lvl: 0.7, skill: 0.97, prize: 42000, bonus: 150000 },
  { id: 'f_sm', name: 'Fórmula Vintage Sin Imán', cls: 'F', noMag: true, req: 'fclas', fee: 40000, tracks: ['judia@3.60', 'embudo@3.41', 'salon@3.60', 'herradura@3.09', 'ocho@3.60'], laps: 8, lvl: 0.75, skill: 0.97, prize: 55000, bonus: 200000 },
  { id: 'f1', name: 'Gran Premio de Fórmula', cls: 'F', req: 'fclas', fee: 50000, tracks: ['nordschleife@2.88', 'monza@3.44', 'granpremio@3.60', 'cisne@3.15', 'mesa@3.03', 'embudo@3.60', 'anillo@3.00', 'serpiente@3.60'], laps: 12, tank: 7, lvl: 0.9, skill: 0.975, prize: 60000, bonus: 300000 }
,
  // ----- Copas temáticas -----
  { id: 'vel_cla', cup: 'vel', name: 'Copa Velocidad Clásicos', cls: 'CLA', req: 'ini', fee: 350, tracks: ['superoval', 'autodromo', 'monza', 'pasillo@0.84', 'trioval@1.19'], laps: 7, lvl: 0.45, skill: 0.92, prize: 750, bonus: 2800 },
  { id: 'tec_cla', cup: 'tec', name: 'Copa Técnica Clásicos', cls: 'CLA', req: 'ini', fee: 350, tracks: ['laberinto@1.24', 'horquilla@1.56', 'montecarlo@0.54', 'embudo@0.87', 'salon@1.13'], laps: 6, lvl: 0.45, skill: 0.92, prize: 750, bonus: 2800 },
  { id: 'ral_cla', cup: 'ral', name: 'Copa Rally Clásicos', cls: 'CLA', req: 'clapro', fee: 600, tracks: ['tobogan', 'safari', 'salto@1.16', 'nieve@1.36', 'desvan@0.74'], laps: 6, lvl: 0.6, skill: 0.93, prize: 1100, bonus: 4000 },
  { id: 'vel_tur', cup: 'vel', name: 'Copa Velocidad Turismos', cls: 'TUR', req: 'tcr', fee: 1600, tracks: ['superoval@1.57', 'trioval@1.76', 'autodromo@1.67', 'monza@1.40', 'pasillo@1.27'], laps: 8, lvl: 0.55, skill: 0.94, prize: 2400, bonus: 8500 },
  { id: 'tec_tur', cup: 'tec', name: 'Copa Técnica Turismos', cls: 'TUR', req: 'tcr', fee: 1600, tracks: ['laberinto@1.95', 'montecarlo@1.17', 'horquilla@2.34', 'embudo@1.43', 'granpremio@1.44'], laps: 7, lvl: 0.55, skill: 0.94, prize: 2400, bonus: 8500 },
  { id: 'ral_ral', cup: 'ral', name: 'Copa Rally Élite', cls: 'RAL', req: 'grb', fee: 4000, tracks: ['tobogan@2.00', 'safari@2.17', 'salto@2.16', 'nieve@2.56', 'serpiente@1.57', 'granpremio@1.87'], laps: 7, lvl: 0.65, skill: 0.95, prize: 5000, bonus: 17000 },
  { id: 'ral_sm', cup: 'ral', name: 'Rally Sin Imán', cls: 'RAL', noMag: true, req: 'wrc', fee: 5000, tracks: ['tobogan@1.48', 'safari@1.54', 'nieve@1.85', 'salto@1.62'], laps: 6, lvl: 0.75, skill: 0.96, prize: 6500, bonus: 22000 },
  { id: 'vel_gt', cup: 'vel', name: 'Copa Velocidad GT', cls: 'GT', req: 'gtopen', fee: 9000, tracks: ['superoval@2.42', 'trioval@2.72', 'autodromo@2.75', 'monza@2.17', 'pasillo@2.15'], laps: 9, lvl: 0.7, skill: 0.96, prize: 11000, bonus: 40000 },
  { id: 'tec_f', cup: 'tec', name: 'Copa Técnica Fórmula', cls: 'F', req: 'fclas', fee: 38000, tracks: ['montecarlo@3.60', 'embudo@3.60', 'granpremio@3.60', 'tobogan@3.60', 'pasillo@3.48'], laps: 9, lvl: 0.8, skill: 0.97, prize: 50000, bonus: 180000 },
  // ----- Resistencia (v6.1): «24 horas» reducidas con noche, lluvia variable, neumáticos y relevos -----
  // v6.6: modo Club, como en los clubes de slot: 4 mangas de 90 s y cada piloto corre una en cada carril; gana quien sume más vueltas
  { id: 'club_cla', cup: 'club', club: true, name: 'Club: mangas de Clásicos', cls: 'CLA', fee: 400, tracks: ['salon', 'salon', 'salon', 'salon'], laps: 999, timed: 90, lvl: 0.35, skill: 0.93, prize: 700, bonus: 2600 },
  { id: 'club_tur', cup: 'club', club: true, name: 'Club: mangas de Turismos', cls: 'TUR', req: 'clapro', fee: 900, tracks: ['mesa', 'mesa', 'mesa', 'mesa'], laps: 999, timed: 90, lvl: 0.45, skill: 0.94, prize: 1500, bonus: 5200 },
  { id: 'club_gt', cup: 'club', club: true, name: 'Club: mangas de GT', cls: 'GT', req: 'gtopen', fee: 3000, tracks: ['salon@2.35', 'salon@2.35', 'salon@2.35', 'salon@2.35'], laps: 999, timed: 90, lvl: 0.6, skill: 0.95, prize: 4200, bonus: 14000 },
  { id: 'end_tur', cup: 'end', endur: true, name: '12 Horas de Turismos (5 min)', cls: 'TUR', req: 'tcr', fee: 2400, tracks: ['autodromo@1.67'], laps: 999, timed: 300, tank: 5, lvl: 0.55, skill: 0.94, prize: 6000, bonus: 9000 },
  { id: 'end_gt', cup: 'end', endur: true, name: '24 Horas GT (7 min)', cls: 'GT', req: 'gtopen', fee: 12000, tracks: ['autodromo@2.75'], laps: 999, timed: 420, tank: 5, lvl: 0.7, skill: 0.96, prize: 30000, bonus: 45000 },
  { id: 'end_pro', cup: 'end', endur: true, name: '24 Horas de Prototipos (8 min)', cls: 'PRO', req: 'lemans', fee: 26000, tracks: ['monza@2.98'], laps: 999, timed: 480, tank: 6, lvl: 0.75, skill: 0.97, prize: 60000, bonus: 90000 },
  // ----- Digital (Advance): 8 coches, 2 carriles, cambios de carril -----
  { id: 'dig_cla', cup: 'dig', digital: true, name: 'Digital Clásicos', cls: 'CLA', req: 'ini', fee: 300, tracks: ['d_serpentin', 'd_sierra@0.75', 'd_ciudad@0.65', 'd_ocho'], laps: 7, lvl: 0.4, skill: 0.92, prize: 900, bonus: 3200 },
  { id: 'dig_tur', cup: 'dig', digital: true, name: 'Digital Turismos', cls: 'TUR', req: 'tcr', fee: 1100, tracks: ['d_sierra@1.23', 'd_costa@1.40', 'd_gran@1.29', 'd_ciudad@1.14'], laps: 8, lvl: 0.55, skill: 0.94, prize: 2800, bonus: 9500 },
  { id: 'dig_gt', cup: 'dig', digital: true, name: 'Digital GT', cls: 'GT', req: 'gtopen', fee: 5500, tracks: ['d_gran@2.33', 'd_costa@2.33', 'd_sierra@2.39', 'd_ocho@2.71'], laps: 9, lvl: 0.7, skill: 0.96, prize: 12500, bonus: 44000 },
  { id: 'dig_f', cup: 'dig', digital: true, name: 'Digital Fórmula', cls: 'F', req: 'fclas', fee: 24000, tracks: ['d_gran@3.60', 'd_costa@3.60', 'd_sierra@3.60'], laps: 10, lvl: 0.8, skill: 0.97, prize: 55000, bonus: 200000 },
  // ----- Clases nuevas -----
  { id: 'kart', cup: 'tec', name: 'Copa Karting', cls: 'KART', req: null, fee: 0, tracks: ['kartodromo@0.65', 'laberinto@1.64', 'montecarlo', 'herradura', 'judia@1.56'], laps: 7, lvl: 0.2, skill: 0.9, prize: 520, bonus: 1700 },
  { id: 'kart_kz', cup: 'tec', name: 'Karting KZ Pro', cls: 'KART', req: 'kart', fee: 450, tracks: ['kartodromo@0.76', 'montecarlo', 'embudo@1.31', 'judia@1.70', 'herradura@1.15'], laps: 8, lvl: 0.6, skill: 0.94, prize: 950, bonus: 3600 },
  { id: 'cam', cup: 'vel', name: 'Campeonato de Camiones', cls: 'CAM', req: 'tcr', fee: 2400, tracks: ['superoval@1.35', 'autodromo@1.35', 'mesa@0.79', 'pasillo', 'peralte@1.99'], laps: 7, lvl: 0.55, skill: 0.94, prize: 3400, bonus: 12000 },
  { id: 'raid', cup: 'ral', name: 'Rally Raid Dakar', cls: 'RAID', req: 'grb', fee: 5200, tracks: ['dakar@1.61', 'baja@1.84', 'tobogan@1.80', 'safari@1.97', 'salto@1.96'], laps: 6, lvl: 0.6, skill: 0.95, prize: 6200, bonus: 21000 },
  { id: 'dig_end', cup: 'dig', digital: true, name: 'Digital Resistencia (3 min)', cls: 'GT', req: 'gtopen', fee: 6500, tracks: ['d_curvas@2.61', 'd_gran@2.33', 'd_costa@2.33'], laps: 999, timed: 180, tank: 6, lvl: 0.7, skill: 0.96, prize: 15000, bonus: 52000 },
  // ---- Circuitos del mundo (Scalextric Digital, 8 coches) ----
  { id: 'w_cla', cup: 'real', digital: true, name: 'Históricos Europeos', cls: 'CLA', req: 'clapro', fee: 700, tracks: ['r_monza@0.36', 'r_nurburgring@0.36', 'r_brandshatch@0.37', 'r_zandvoort@0.61', 'r_monaco@0.36'], laps: 3, lvl: 0.5, skill: 0.93, prize: 950, bonus: 3600 },
  { id: 'w_esp', cup: 'real', digital: true, name: 'Campeonato de España', cls: 'CLA', req: 'w_cla', fee: 900, tracks: ['r_jarama', 'r_valencia@0.36', 'r_barcelona@0.36', 'r_madring@0.36'], laps: 3, lvl: 0.6, skill: 0.94, prize: 1150, bonus: 4300 },
  { id: 'w_tur', cup: 'real', digital: true, name: 'Turismos: Gira Europea', cls: 'TUR', req: 'tcr', fee: 2400, tracks: ['r_hockenheim@0.76', 'r_estoril@0.66', 'r_hungaroring@0.60', 'r_redbullring@0.51', 'r_imola@0.55', 'r_magnycours@0.52'], laps: 3, lvl: 0.55, skill: 0.94, prize: 3400, bonus: 13000 },
  { id: 'w_tur2', cup: 'real', digital: true, name: 'Turismos: Gira Mundial', cls: 'TUR', req: 'w_tur', fee: 3000, tracks: ['r_macau@0.44', 'r_bathurst@0.36', 'r_longbeach', 'r_buenosaires@0.37', 'r_istanbul@0.42', 'r_sochi@0.36'], laps: 3, lvl: 0.65, skill: 0.95, prize: 4200, bonus: 16000 },
  { id: 'w_gt', cup: 'real', digital: true, name: 'GT Mundial', cls: 'GT', req: 'gtopen', fee: 8000, tracks: ['r_spa@0.61', 'r_bathurst@0.72', 'r_lagunaseca@2.19', 'r_paulricard@0.88', 'r_nurburgring', 'r_mugello@0.50'], laps: 3, lvl: 0.6, skill: 0.95, prize: 12500, bonus: 48000 },
  { id: 'w_gt2', cup: 'real', digital: true, name: 'GT América', cls: 'GT', req: 'w_gt', fee: 9000, tracks: ['r_cota', 'r_watkinsglen', 'r_indianapolis@1.44', 'r_lagunaseca@2.23', 'r_miami@0.87', 'r_lasvegas@0.83', 'r_mexico@1.37'], laps: 3, lvl: 0.7, skill: 0.96, prize: 13500, bonus: 52000 },
  { id: 'w_pro', cup: 'real', digital: true, name: 'Resistencia Mundial', cls: 'PRO', req: 'lemans', fee: 22000, tracks: ['r_cota@1.48', 'r_spa', 'r_lemans@0.39', 'r_suzuka@0.36', 'r_bahrain@1.51', 'r_losail@1.15', 'r_monza@1.31'], laps: 2, lvl: 0.65, skill: 0.96, prize: 27000, bonus: 100000 },
  { id: 'w_f1', cup: 'real', digital: true, name: 'Mundial de Fórmula (I)', cls: 'F', req: 'fclas', fee: 40000, tracks: ['r_bahrain@1.77', 'r_jeddah@1.09', 'r_albertpark@1.47', 'r_suzuka@0.42', 'r_shanghai@0.71', 'r_miami@1.50', 'r_imola@1.78', 'r_monaco@1.13', 'r_montreal@2.36', 'r_barcelona@1.55', 'r_redbullring@1.90', 'r_silverstone@1.51'], laps: 3, lvl: 0.65, skill: 0.96, prize: 42000, bonus: 160000 },
  { id: 'w_f2', cup: 'real', digital: true, name: 'Mundial de Fórmula (II)', cls: 'F', req: 'w_f1', fee: 45000, tracks: ['r_hungaroring@2.33', 'r_spa@1.17', 'r_zandvoort@2.17', 'r_monza@1.52', 'r_baku@1.47', 'r_singapore@1.59', 'r_cota@1.77', 'r_mexico@2.26', 'r_interlagos@2.18', 'r_lasvegas@1.39', 'r_losail@1.44', 'r_yasmarina@1.61'], laps: 3, lvl: 0.75, skill: 0.97, prize: 48000, bonus: 185000 },
  { id: 'w_fcl', cup: 'real', digital: true, name: 'Leyendas de la Fórmula', cls: 'F', req: 'fclas', fee: 36000, tracks: ['r_kyalami', 'r_jacarepagua@1.60', 'r_buenosaires@1.51', 'r_estoril@2.13', 'r_magnycours', 'r_hockenheim@2.38', 'r_sepang@1.85', 'r_istanbul@1.63'], laps: 3, lvl: 0.6, skill: 0.95, prize: 44000, bonus: 160000 }
];

var RIVAL_NAMES = ['Toni "Chispas" Vidal', 'Marta Ferrer', 'Paco Trencillas', 'Lucía Ortega', 'Raúl "El Imán" Soler', 'Nuria Blasco',
  'Iker Etxeberria', 'Carmen Ruiz', 'Javi Piñón', 'Elena Montes', 'Sergio Calvo', 'Pilar "Guía" Navas', 'Dani Rocamora', 'Ana Lozano'];

var POINTS = [10, 7, 5, 3];
var POINTS8 = [10, 8, 6, 5, 4, 3, 2, 1, 0, 0, 0, 0]; // v6.21: hasta 12 coches (rally de 10)
var PRIZE8 = [1, 0.62, 0.42, 0.28, 0.18, 0.11, 0.06, 0.03, 0.02, 0.01, 0, 0];
var BONUS8 = [1, 0.5, 0.28, 0.12, 0, 0, 0, 0, 0, 0, 0, 0];
var CAR_COLORS = ['#e53935', '#1e88e5', '#fdd835', '#43a047', '#ff7043', '#ab47bc', '#00acc1', '#f5f5f5'];
var PRIZE_SPLIT = [1, 0.6, 0.35, 0.15];
var BONUS_SPLIT = [1, 0.45, 0.2, 0];
var LANE_OFFS = [0.1725, 0.0575, -0.0575, -0.1725]; // + = izquierda. v4.7: carriles un 15 % más separados
var LANE_COLORS = ['#e53935', '#1e88e5', '#fdd835', '#43a047'];

// ===== Rivales con carácter =====
// trait: agresivo (rápido pero falla), metodico (constante), nervioso (falla bajo presión), veterano (elige bien el carril)
var RIVALS = [
  { name: 'Toni "Chispas" Vidal', trait: 'agresivo' }, { name: 'Marta Ferrer', trait: 'metodico' }, { name: 'Paco Trencillas', trait: 'veterano' },
  { name: 'Lucía Ortega', trait: 'nervioso' }, { name: 'Raúl "El Imán" Soler', trait: 'agresivo' }, { name: 'Nuria Blasco', trait: 'metodico' },
  { name: 'Iker Etxeberria', trait: 'nervioso' }, { name: 'Carmen Ruiz', trait: 'veterano' }, { name: 'Javi Piñón', trait: 'agresivo' },
  { name: 'Elena Montes', trait: 'metodico' }, { name: 'Sergio Calvo', trait: 'nervioso' }, { name: 'Pilar "Guía" Navas', trait: 'veterano' },
  { name: 'Dani Rocamora', trait: 'agresivo' }, { name: 'Ana Lozano', trait: 'metodico' }
];
var TRAITS = {
  agresivo: { label: 'Agresivo', skill: 0.008, mis: 1.9, lines: ['Hoy no pienso levantar el dedo del gatillo.', 'Las curvas son para los cobardes.', 'Si derrapo, derrapo rápido.'] },
  metodico: { label: 'Metódico', skill: -0.004, mis: 0.4, lines: ['Vuelta a vuelta. Sin errores.', 'He medido cada curva de este circuito.', 'La regularidad gana campeonatos.'] },
  nervioso: { label: 'Nervioso', skill: 0.002, mis: 1.1, lines: ['¿Me vas a tener detrás toda la carrera?', 'No me gusta que me miren el alerón...', 'Hoy me noto las manos frías.'] },
  veterano: { label: 'Veterano', skill: 0.003, mis: 0.8, lines: ['Llevo treinta años limpiando trencillas, chaval.', 'El carril bueno siempre es el mío.', 'Ya ganaba aquí cuando tú ibas en pañales.'] }
};

// ===== Patrocinadores =====
var SPONSORS = [
  { name: 'Lubricantes Chispa', color: '#ff7a00', goal: 'top3clean' }, { name: 'Neumáticos Agarre+', color: '#1e88e5', goal: 'fastest' },
  { name: 'Pinturas Rayo', color: '#fdd835', goal: 'win' }, { name: 'Café Turbo', color: '#8d6e63', goal: 'top2' },
  { name: 'Seguros Trompo', color: '#43a047', goal: 'noOff' }, { name: 'Baterías Voltio', color: '#ab47bc', goal: 'purple' },
  { name: 'Talleres Piñón', color: '#e53935', goal: 'beatBest' }
];
var GOALS = {
  top3clean: 'Podio sin salirte de pista', fastest: 'Hacer la vuelta rápida', win: 'Ganar la carrera', top2: 'Acabar entre los dos primeros',
  noOff: 'Terminar sin ninguna salida', purple: 'Marcar 2 sectores lila (mejores de la carrera)', beatBest: 'Ganar al rival mejor clasificado'
};
var GOAL_PAY = { top3clean: 0.55, fastest: 0.45, win: 0.7, top2: 0.5, noOff: 0.35, purple: 0.5, beatBest: 0.45 };

// ===== Motores reales de slot 1:32 (rpm en vacío y par de arranque a 12 V, datos de fabricante) =====
// can: S = lata corta, L = lata larga (boxer), F = plano (Flat-6), N = estrecho (F1)
var MOTORS = [
  { id: 'sit-v12-19', brand: 'Slot.it', name: 'V12/3-19', rpm: 19500, tq: 130, can: 'S' },
  { id: 'policar-dfv', brand: 'Policar', name: 'F1 DFV-25K', rpm: 24500, tq: 95, can: 'N' },
  { id: 'nsr-shark20', brand: 'NSR', name: 'Shark EVO 20K', rpm: 20000, tq: 150, can: 'S' },
  { id: 'sit-v12-21', brand: 'Slot.it', name: 'V12/4 21K', rpm: 21000, tq: 150, can: 'S' },
  { id: 'nsr-shark215', brand: 'NSR', name: 'Shark EVO 21.5', rpm: 21900, tq: 164, can: 'S' },
  { id: 'sit-v123-215', brand: 'Slot.it', name: 'V12/3 21.5K', rpm: 21500, tq: 170, can: 'S' },
  { id: 'ts-mach21', brand: 'Thunderslot', name: 'Mach 21.5K', rpm: 21500, tq: 175, can: 'S' },
  { id: 'sit-v12-23', brand: 'Slot.it', name: 'V12/4 23K', rpm: 23000, tq: 170, can: 'S' },
  { id: 'nsr-shark25', brand: 'NSR', name: 'Shark EVO 25', rpm: 25000, tq: 180, can: 'S' },
  { id: 'sit-v123-25', brand: 'Slot.it', name: 'V12/3 25K', rpm: 25000, tq: 180, can: 'S' },
  { id: 'sit-v123-29', brand: 'Slot.it', name: 'V12/3 29K', rpm: 29000, tq: 160, can: 'S' },
  { id: 'nsr-shark28', brand: 'NSR', name: 'Shark EVO 28K', rpm: 28000, tq: 200, can: 'S' },
  { id: 'nsr-shark32', brand: 'NSR', name: 'Shark EVO 32K', rpm: 32000, tq: 210, can: 'S' },
  { id: 'sit-flat6-205', brand: 'Slot.it', name: 'Flat-6 20.5K', rpm: 20500, tq: 200, can: 'F' },
  { id: 'sit-flat6r-22', brand: 'Slot.it', name: 'Flat-6 R 22K', rpm: 22000, tq: 220, can: 'F' },
  { id: 'sit-flat6s-225', brand: 'Slot.it', name: 'Flat-6 S 22.5K', rpm: 22500, tq: 230, can: 'F' },
  { id: 'sit-flat6rs-25', brand: 'Slot.it', name: 'Flat-6 RS 25K', rpm: 25000, tq: 240, can: 'F' },
  { id: 'nsr-babyking', brand: 'NSR', name: 'Baby King EVO3 17K', rpm: 17000, tq: 245, can: 'L' },
  { id: 'ninco-nc6', brand: 'Ninco', name: 'NC-6 Crusher', rpm: 19050, tq: 284, can: 'L' },
  { id: 'sa-sprinter', brand: 'Scaleauto', name: 'SC-0025C Sprinter', rpm: 21500, tq: 300, can: 'L' },
  { id: 'sit-boxer2', brand: 'Slot.it', name: 'Boxer/2 21.5K', rpm: 21500, tq: 340, can: 'L' },
  { id: 'nsr-king21', brand: 'NSR', name: 'King EVO3 21K', rpm: 21400, tq: 350, can: 'L' }
];
// motor que trae de serie cada clase
var MOTOR_STOCK = { DRAG: 'policar-dfv', KART: 'sit-v12-19', CLA: 'sit-v12-19', TUR: 'nsr-shark20', CAM: 'nsr-babyking', RAL: 'sit-flat6-205', RAID: 'nsr-babyking', GT: 'sit-v12-21', PRO: 'sit-flat6-205', F: 'policar-dfv' };
// v4.7: cada clase solo admite cuatro motores, de menos a más: un paso suave, uno equilibrado y dos tope (uno de punta, otro de par)
var MOTOR_SETS = {
  KART: ['nsr-shark20', 'sit-v123-215', 'nsr-shark25', 'nsr-babyking'], CLA: ['nsr-shark20', 'sit-v123-215', 'nsr-shark25', 'nsr-babyking'],
  TUR: ['sit-flat6-205', 'sit-v123-29', 'nsr-babyking', 'sit-flat6rs-25'], CAM: ['ninco-nc6', 'sa-sprinter', 'nsr-shark32', 'nsr-king21'],
  RAL: ['ninco-nc6', 'sa-sprinter', 'sit-boxer2', 'nsr-king21'], RAID: ['ninco-nc6', 'sa-sprinter', 'nsr-shark32', 'nsr-king21'],
  GT: ['ts-mach21', 'sit-v123-29', 'ninco-nc6', 'sa-sprinter'], PRO: ['sit-flat6r-22', 'sit-flat6rs-25', 'nsr-shark32', 'sit-boxer2'],
  F: ['sit-v12-21', 'sit-v12-23', 'sit-v123-25', 'sit-v123-29'],
  DRAG: ['sit-v12-21', 'sit-v12-23', 'sit-v123-25', 'sit-v123-29']
};
var MOTOR_TIER = 1.14; // cada «nivel» de potencial equivale a un 14 % más de potencia del motor
function motorById(id) { for (var i = 0; i < MOTORS.length; i++) if (MOTORS[i].id === id) return MOTORS[i]; return null; }
function motorStock(cls) { return motorById(MOTOR_STOCK[cls]); }
// potencia relativa (rpm x par / 4) frente al motor de serie, en niveles de potencial
function motorTier(cls, m) { var s0 = motorStock(cls); return Math.round(Math.log(m.rpm * m.tq / (s0.rpm * s0.tq)) / Math.log(MOTOR_TIER)); }
// multiplicadores: la potencia sube todo; dentro de la misma potencia, más rpm dan punta y más par, empuje y freno motor
function motorMul(cls, m) {
  var s0 = motorStock(cls), rr = m.rpm / s0.rpm, tr = m.tq / s0.tq, pr = rr * tr;
  return { v: Math.pow(pr, 0.28) * Math.pow(rr, 0.15), a: Math.pow(pr, 0.18) * Math.pow(tr, 0.12), b: Math.pow(tr, 0.15) };
}

// ===== Categorías de potencia dentro de cada clase (por CV/t, tercios de la clase) =====
var PC_CUT = {};
function powerCat(car) {
  var cls = car.cls;
  if (!PC_CUT[cls]) {
    var l = CARS.filter(function (k) { return k.cls === cls; }).map(function (k) { return k.cv / k.kg; }).sort(function (a, b) { return a - b; });
    PC_CUT[cls] = [l[Math.floor(l.length / 3)], l[Math.floor(l.length * 2 / 3)]];
  }
  var pw = car.cv / car.kg, c = PC_CUT[cls];
  return pw < c[0] ? 1 : pw < c[1] ? 2 : 3;
}
var PC_NAMES = { 1: 'Cat. 1', 2: 'Cat. 2', 3: 'Cat. 3' };
