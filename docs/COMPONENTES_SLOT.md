# Catálogo de componentes y proveedores del mundo del slot

> Documento de diseño. **Todavía no está en el juego.** Recoge marcas y piezas reales del slot (sobre todo escala 1:32) y propone cómo podrían traducirse a mejoras dentro de Slot Racing.
>
> Las cifras de rpm y par son las que publican los fabricantes o las tiendas. Los efectos de juego son propuestas. Antes de usar nombres comerciales en una versión pública, conviene revisar las licencias.

---

## 1. Neumáticos

En slot, el neumático trasero es la mejora que más cambia el coche. Lo que importa es:

- el **material**: goma, uretano, silicona o espuma;
- el **compuesto**: lo blando que es;
- la **medida**: diámetro × ancho;
- si está **rectificado**: lijado para que quede perfectamente redondo.

| Proveedor | Líneas / compuestos | Características reales | Efecto propuesto en el juego |
|---|---|---|---|
| **Slot.it** (Italia) | P6 (para pistas Scalextric Sport, Carrera y madera), F15, F22, F30, N22, N18, C1, Z0/Z1 (solo delanteros), S1/S2 (silicona), SP25 (espuma) | F22: compuesto blando, válido para cualquier superficie. N22 y N18 se rectifican fácil; F22 es difícil de rectificar. Slot.it publica una tabla de compuestos por superficie. | Familia "Racing". F22 → mucho agarre y desgaste medio. N22 → agarre algo menor pero más constante. P6 → ideal en pista de plástico. Silicona → agarre muy alto que cae si la pista tiene polvo. |
| **NSR** (Italia) | Supergrip, Ultragrip, Extragrip, No Friction (para pruebas) | Supergrip: goma de alto agarre para competición. No Friction: mínima resistencia, pensado para ajustar el chasis. | Supergrip → +agarre. No Friction → −agarre (solo sirve para el modo prueba). |
| **Policar** (línea de Slot.it) | F22, G25 (fórmula clásica) | Neumáticos para los monoplazas clásicos. | Exclusivo de la clase Fórmula. |
| **Ortmann** (Alemania) | Gomas "made in Germany" para 1:32 y 1:24 | Clásico entre aficionados europeos: buen agarre en pistas de plástico. | Neumático "artesano": agarre alto y algo caro. |
| **Paul Gage Tires** (Canadá) | Uretano hecho a mano; serie "XPG" y blandos "XXD" | Uretano: menos agarre que una buena goma, pero dura muchísimo y no ensucia la pista. | Desgaste casi nulo, agarre medio. Perfecto para resistencia. |
| **Sloting Plus** (España) | Neumáticos de competición y llantas de aluminio | Marca española muy presente en las competiciones de club. | Opción de taller "made in Spain". |
| **Scaleauto** (España) | Neumáticos de goma para sus GT y para 1:24 | Pensados para sus propios chasis de aluminio. | Bonificación si se combinan con chasis Scaleauto. |
| **Avant Slot** (España) | Neumáticos de rally (lisos y con dibujo) | Para coches de rally y raid. | Agarre extra en tierra y barro, peor en asfalto. |

**Para el juego**: separar el compuesto de carrera (Blando, Medio y Duro, ya implementados) del **material del neumático**, que sería una mejora del taller. Así hay dos decisiones: qué neumático montas (inversión) y qué compuesto usas en cada carrera (estrategia).

---

## 2. Motores

En slot, cada motor se define por sus **rpm** (velocidad punta), su **par** en g·cm (aceleración) y su **formato**: lata corta o larga, y montaje *inline*, *sidewinder* o *anglewinder*.

| Proveedor | Modelos | Datos publicados (a 12 V) | Efecto propuesto |
|---|---|---|---|
| **NSR** | Baby King EVO3 | 17.000 rpm · 245 g·cm (lata larga) | Motor de entrada para turismos y clásicos: mucho par, punta corta. |
| NSR | King EVO3 | 21.400 rpm · 350 g·cm (lata larga) | El estándar de competición de GT. Equilibrado. |
| NSR | King EVO 25K / 30K / 46K | 25.000 / 30.000 / 46.000 rpm · 350-365 g·cm | Escalones de "preparación": más punta, más consumo y más calor. |
| NSR | Shark EVO 20K / 21.9K / 25K / 28K / 32K / 46K | De 20.000 rpm · 150 g·cm hasta 46.000 rpm · 290 g·cm (lata corta) | Motores para coches ligeros. Mucha punta y menos par. |
| **Slot.it** | V12/4 21K · 23K · 29K | 21.000 rpm · 150 g·cm; 23.000 rpm · 170 g·cm | Motor fino y suave, buena frenada. Para prototipos. |
| **Policar** | DFV-25K | 24.500 rpm · 95 g·cm | Motor de los fórmula clásicos. |
| **Scaleauto** | Sprinter-1 (SC-0028) | 18.000 rpm (lata larga) | Motor de iniciación con mucho par. |
| **ThunderSlot** | Mach 21 | 21.500 rpm · 175 g·cm | Alternativa a NSR para GT. |
| **Scalextric** | Motor de serie sidewinder | 18.000 rpm | El motor "de caja": base de todas las preparaciones. |
| Otros | Sideways, Piranha, RevoSlot, RMS, Cyclone, Predator | — | Para ampliar el catálogo más adelante. |

**Para el juego**: el juego ya tiene un catálogo de motores. Se podrían añadir dos ideas:

- **Rpm y par como dos ejes separados**: punta y aceleración.
- **Calor del motor**: con muchas rpm se calienta en carreras largas y pierde potencia.

Esto daría sentido a elegir motores distintos según el circuito.

---

## 3. Piñones y coronas (transmisión)

La relación de transmisión se escribe "piñón/corona", por ejemplo 11/36. Una corona más grande o un piñón más pequeño dan una relación más corta: más aceleración y menos punta.

| Proveedor | Piezas | Notas |
|---|---|---|
| **Slot.it** | Piñones de latón, coronas de plástico y de *ergal* (aluminio) para *inline*, *sidewinder* y *anglewinder* | Las coronas de aluminio son más precisas y duran más. Las de plástico son más silenciosas y baratas. |
| **NSR** | Piñones y coronas para *inline*, *sidewinder* y *anglewinder* | Muchas medidas (piñones de 9 a 14 dientes; coronas de 27 a 42). |
| **Sloting Plus** | Coronas de aluminio y piñones | Muy habituales en España. |
| **Scaleauto** | Coronas y piñones para sus chasis | — |
| **Scalextric / Carrera** | Piezas de serie | Las de serie hacen más ruido y tienen holgura. |

**Para el juego**:

- **Relación**: el ajuste "Corta / Larga" ya existe. Podría pasar a ser una lista real de piñón y corona (9/27, 10/30, 11/36, 12/36…) con su relación numérica.
- **Material de la corona**:
  - Plástico: barata y algo de holgura (pierde un 1-2 % de aceleración).
  - Aluminio: precisa y cara.
- **Configuración del motor**:
  - *Inline*: estable, buena en curvas rápidas.
  - *Sidewinder*: neutra.
  - *Anglewinder*: compromiso entre las dos.

  Sería una característica del coche y no una mejora.

---

## 4. Imanes

El imán bajo el chasis "pega" el coche a los raíles de acero de la pista.

| Proveedor | Piezas | Notas |
|---|---|---|
| **Slot.it** | Imanes de neodimio de varias fuerzas y formas (redondos y de barra) y soportes regulables | La altura del imán cambia mucho la fuerza. |
| **NSR** | Imanes de neodimio y soportes | — |
| **Scaleauto** | Portaimanes regulables | — |
| **Scalextric** | "Magnatraction" de serie | Imán fuerte: fácil para iniciarse. |
| **Carrera** | Imán de serie y suplementos | — |

**Para el juego**: hoy el imán es un nivel (Imán 0-5) y una altura en los reglajes. Se podría convertir en dos piezas:

- **Fuerza del imán**: débil, medio o fuerte.
- **Posición**: delantera, central o trasera.
  - Delantera: el coche gira mejor.
  - Trasera: la cola se va menos.

Las categorías "Sin imán" (lo habitual en clubes) seguirían premiando el buen pilotaje.

---

## 5. Diferenciales y transmisión 4×4

En el slot 1:32 de competición **no se usan diferenciales**. El eje trasero es macizo y las dos ruedas giran a la vez. Lo que existe:

- **Coches 4×4** de rally y raid, sobre todo de **Avant Slot** y la antigua **Ninco**. La tracción delantera se consigue con correas o con un cardán.
- **Ejes y rodamientos**: ejes de 3/32" (2,38 mm), de acero o huecos (Sloting Plus, Slot.it, NSR); rodamientos de bolas o casquillos de bronce.

**Para el juego**:

- **No inventar un diferencial**, porque en slot no es realista. Una alternativa razonable sería un **"kit 4×4"** solo para rally y raid: más tracción en tierra, más peso y menos punta.
- **Rodamientos de bolas**: menos rozamiento, +1-2 % de punta. La contrapartida es que necesitan mantenimiento.
- **Eje hueco**: menos peso.

---

## 6. Chasis

| Proveedor | Tipo de chasis | Notas |
|---|---|---|
| **Slot.it** | Plástico de competición, con soporte del motor separado (permite que la carrocería "flote") | Muy ajustable. |
| **NSR** | Chasis de plástico triangular y "Evo", en varias durezas (blando, medio, duro) | La dureza cambia cómo se comporta el coche. |
| **Scaleauto** | Chasis de aluminio y de "Home Racing" | Más rígidos y más pesados: muy estables. |
| **Avant Slot** | Chasis de rally y raid con suspensión | — |
| **Sideways / Racer** | Chasis de competición para Grupo 5 y GT | — |
| **Plafit**, **Black Arrow** (escala 1:24) | Latón y fibra | Para una posible expansión a 1:24. |
| **Scalextric, Carrera, SCX** | Chasis de serie | Base de partida. |

**Para el juego**: cambiar la mejora "Chasis ligero" por una elección de **material y dureza**:

| Chasis | Agarre en curva | Estabilidad | Peso |
|---|---|---|---|
| Plástico blando | Alto | Rebota en los cambios de rasante | — |
| Plástico duro | — | Precisión | — |
| Aluminio | — | Muy estable | Más pesado |

---

## 7. Guías y trencillas

| Proveedor | Piezas | Efecto propuesto |
|---|---|---|
| Slot.it, NSR, Sloting Plus | Guías de competición: más profundas y más ligeras | Mejora "Guía": el coche se sale menos de la ranura (ya existe como "Guía y trencillas"). |
| Slot.it, Ninco, Carrera | Trencillas de cobre, normales y blandas | Las blandas conducen mejor, pero se gastan antes. |

---

## 8. Llantas

| Proveedor | Piezas | Efecto propuesto |
|---|---|---|
| Slot.it, NSR, Sloting Plus | Llantas de aluminio (traseras de 15,8 a 17,3 mm; fórmula de 13,8 mm), de plástico ligero, con tornillo o a presión | Aluminio: −peso giratorio y +aceleración. Ya se ven en el juego (llantas doradas con neumáticos 3+). Se podrían separar como pieza. |

---

## 9. Mandos y electrónica (no son piezas del coche, pero cambian mucho la experiencia)

| Proveedor | Modelos | Qué aporta |
|---|---|---|
| **Slot.it** | SCP (mandos electrónicos) | Freno y curva ajustables. |
| **Professor Motor** (EE. UU.) | Mandos electrónicos de competición | — |
| **DS Racing**, **Parma** | Mandos de resistencia (clásicos) | — |
| **Scalextric / Carrera** | Mandos de serie | — |

**Para el juego**: el "gatillo pulsado" (todo o nada) y la curva del gatillo ya existen. Un **mando mejorable** se podría vender en la tienda:

- mando de serie (curva fija);
- mando de competición (curva y freno ajustables);
- mando electrónico (con "anti-derrape").

Encaja con el estilo del juego: el mando es la pieza más personal del piloto.

---

## 10. Pistas (por si algún día se usan para la ambientación)

| Fabricante | Notas |
|---|---|
| Scalextric (Sport / Classic) | La más extendida en Europa. |
| Carrera (Evolution / Digital 132) | Más ancha; raíles altos. |
| Ninco | Superficie rugosa: necesita otros compuestos. |
| SCX | Heredera de Scalextric en España. |
| Pista de madera (MDF) | Fresada a medida, la más usada en clubes. |

---

## Cómo encajarlo en el juego (propuesta de fases)

1. **Fase 1, solo taller**: cada mejora actual (Motor, Imán, Neumáticos, Piñón, Chasis, Guía) pasa a ser una **pieza con marca y modelo** del catálogo, con su precio y sus datos. Las cuentas internas pueden seguir siendo las mismas.
2. **Fase 2, decisiones**: piezas con contrapartidas. Por ejemplo, un compuesto con mucho agarre que se gasta pronto, o un motor con mucha punta que se calienta.
3. **Fase 3, patrocinio**: un contrato con un fabricante da descuentos en sus piezas y obliga a montarlas, igual que en los equipos reales.
