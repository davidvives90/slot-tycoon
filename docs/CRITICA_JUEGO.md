# Slot Racing: crítica sincera y qué haría yo

Versión revisada: 6.5.0. Va de lo más grave a lo menos grave, y cada punto explica por qué importa.

---

## Resumen

El juego tiene **muchísimo contenido** y un núcleo muy bueno:

- dosificar el gatillo para no salirte;
- la estética de maqueta;
- la variedad de categorías.

Su problema principal es otro: **ha crecido por capas** y se nota. Hay muchos sistemas que no se explican entre sí: carrera, piloto, equipo, patrocinadores, némesis, resistencia, online, reto diario, evento semanal y comunidad. Además, conviven dos estilos de pantalla (nativas y web).

Un jugador nuevo no sabe qué hacer primero, y uno veterano no ve claro hacia dónde progresa.

**Lo que más rentabilidad daría ahora:**

1. Ordenar el inicio y la navegación.
2. Un único hilo de progreso ("Temporada").
3. Más información del coche en pista.
4. Unificar el diseño de todas las pantallas.

---

## 1. Menús y navegación

**Problemas**

- **La portada tiene demasiadas puertas al mismo nivel**: campeonatos, carrera rápida, entrenamiento, garaje, taller, concesionario, piloto, equipo, online, reto, galería, logros… Todo pesa lo mismo, y nada te dice "lo siguiente que deberías hacer es esto".
- **Dos tecnologías de pantalla.** Unas pantallas son nativas (Compose) y otras son web dentro del juego: creador de circuitos, creador de campeonatos, buscador, vitrina. Cambian la tipografía, los botones, la animación del botón "atrás" y cómo se desplaza la pantalla. El jugador lo nota como "otra app".
- **Lista de campeonatos larguísima.** Hay unos 49 oficiales repartidos en secciones que se pliegan, muchos con candado, y no se ve qué te falta para abrirlos sin entrar en cada uno.
- **Funciones duplicadas**: el entrenamiento se lanza desde varios sitios, los reglajes desde el campeonato y desde el taller, y los rankings están en Online y en el piloto.

**Qué haría y por qué**

- **Portada con una tarjeta principal "Siguiente paso"**: la próxima carrera del campeonato, o "Inscríbete en X" si no estás en ninguno. Debajo, 4 accesos grandes (Correr, Garaje, Piloto, Online) y el resto dentro de cada uno. *Porque los juegos de gestión enganchan cuando siempre está claro el siguiente objetivo.*
- **Pasar las pantallas web a nativas**, empezando por el creador de campeonatos y el buscador. O, si no, igualar su estilo a las nativas con la misma tipografía, los mismos colores y botones de la misma altura. *Porque la coherencia es lo que hace que una app parezca "de verdad".*
- **Campeonatos como un "árbol de carrera" por categoría**, con el siguiente que se desbloquea bien visible y una vista previa de lo que pide. *Porque los candados sin contexto frustran.*

---

## 2. Diseño visual

**Lo bueno**

- La pista 3D tilt-shift es el gran acierto del juego. Tiene personalidad.
- Los coches detallados, el podio y la vitrina están al nivel.

**Problemas**

- **El HUD de carrera está muy cargado**: posición, vuelta, sectores, tiempos, lista de rivales, minimapa, velocidad, combustible, neumático, botones de cámara, foto, boxes, sombra y avance rápido. En un móvil pequeño tapa la pista, que es justo lo bonito.
- **Iconos con emoji** (🔧 🌧 👻 ⛽…). Son cómodos, pero cada móvil los dibuja distinto y quedan menos profesionales que unos iconos propios.
- **Mezcla de estilos en las tarjetas**: unas tienen borde de color, otras sombra y otras chips. No hay una jerarquía clara entre información y acción.

**Qué haría**

- **HUD en dos capas.**
  - Fija: solo posición, vuelta y gatillo.
  - Al tocar la pantalla o en recta: tiempos y rivales.
  - Minimapa más pequeño y medio transparente.

  *Porque en slot se mira la pista, no los números.*
- **Un juego de iconos propio** (unos 20 SVG) en lugar de emoji.
- **Guía de estilo mínima**: 3 tipos de tarjeta (información, acción y destacada) y 2 alturas de botón.

---

## 3. Información

**Problemas**

- **Los números no se explican.** "Agresividad 64", "dificultad 7/10", "CV", "g de agarre", "×1,27" en el nombre del circuito… El jugador no sabe qué significan ni cómo afectan.
- **Los reglajes se hacen a ciegas.** Cambias altura del imán, piñón o compuesto, pero no ves el efecto en la vuelta hasta correr.
- **Hay poca información después de la carrera.** Sale el resultado y la economía, pero no *por qué* perdiste: dónde se te fue el coche o qué rival era más rápido en recta.
- **Los nombres "×escala" de los circuitos** (por ejemplo "Circuito del Pasillo ×1.27") son un detalle técnico que no aporta nada al jugador.

**Qué haría**

- **Ficha de "qué cambia"** en cada reglaje y cada mejora: "−0,15 s por vuelta estimado en este circuito". El cálculo ya existe en el código (`simLapTime`), solo falta mostrarlo. *Porque convierte un menú de números en decisiones.*
- **Informe de carrera**:
  - Vuelta rápida.
  - Sectores donde pierdes.
  - Salidas de pista en el mapa.
  - Comparación con el ganador.

  *Porque perder sabiendo por qué engancha; perder sin saberlo frustra.*
- **Quitar el "×escala" del nombre** y mostrar la longitud en metros.

---

## 4. Jugabilidad

**Lo bueno**

- El gatillo analógico y el límite de agarre se sienten bien.
- Las salidas de pista castigan sin ser injustas.
- La salida pro y los relevos de resistencia añaden profundidad.

**Problemas**

- **Toda la habilidad está en un solo control.** Es fiel al slot, pero a las pocas horas cada circuito se resuelve memorizando dónde soltar. Falta variedad *dentro* de la carrera.
- **La IA no tiene personalidad visible.** Los rasgos y las némesis existen, pero en pista todos los rivales conducen parecido.
- **La estrategia era plana**: todos iban con el compuesto blando. Lo he corregido en esta versión con la degradación por vuelta, pero falta enseñarlo: un aviso cuando tu neumático cae ("−6 % de agarre") y la estrategia de los rivales en la parrilla.
- **Los cambios de carril** se eliminaron por confusos. En el analógico real el carril es fijo, así que está bien. En digital, en cambio, adelantar cambiando de carril es *la* gracia, y merecería un tutorial y un botón muy claros.
- **La dificultad va a escalones.** Saltar de categoría puede pasar de "gano sobrado" a "no veo a nadie".

**Qué haría**

- **Eventos dentro de la carrera**: aceite en una curva, coche parado (bandera amarilla), "el coche de seguridad" del slot (todos al 50 %), lluvia que empieza a mitad de carrera. *Porque rompen la memorización sin cambiar el control.*
- **Personalidad de la IA visible**: el agresivo frena tarde y se sale más; el constante nunca falla pero es lento; el de lluvia brilla con agua. Se mostraría con un icono en la lista de rivales. *Porque un rival con nombre y estilo es una historia.*
- **Dificultad adaptativa suave** dentro de cada campeonato. Si llevas 3 victorias seguidas por más de 2 s, la IA mejora un 1 %, y al revés. *Porque mantiene la tensión sin que el jugador se dé cuenta.*
- **Modo "Club"**: carreras por mangas, como en los clubes reales. Cada piloto corre en todos los carriles y se suman las vueltas. Es muy de slot y casi ningún juego lo tiene.

---

## 5. Progresión y economía

**Problemas**

- **Demasiadas fuentes de dinero y XP**: premios, bonus de campeón, sueldo de equipo, patrocinadores, hitos, evento semanal, reto diario… El dinero deja de importar pronto.
- **El piloto y el coche progresan por separado** y no se cruzan. Mejorar el piloto no cambia lo que compras ni al revés.
- **No hay sumideros de dinero con sentido** una vez tienes los coches buenos.

**Qué haría**

- **Temporada como hilo central**: un calendario con 6-8 citas que mezcla campeonatos, una prueba de resistencia y un evento online. Al final hay un ranking de temporada y un ascenso de división. *Porque da un objetivo a semanas vista.*
- **El dinero se invierte en el equipo**: mecánicos, banco de pruebas que desbloquea la estimación de "qué cambia", túnel de viento o simulador. Así el dinero se convierte en información y ventaja, no solo en piezas. *Porque es el sumidero natural de un tycoon.*
- **Catálogo de piezas reales** (ver `COMPONENTES_SLOT.md`) para que mejorar el coche sea elegir y no solo subir niveles.

---

## 6. Técnico y rendimiento

- **Un único archivo JS de unos 930 KB** dentro del WebView. Funciona, pero cada nombre global puede chocar con otro; ya pasó dos veces, y por eso el script de compilación ahora lo comprueba. Pasar a módulos (ES modules o un empaquetador) evitaría esa clase de errores.
- **Pantallas web pintadas desde cero en cada cambio** (`rerender`). En móviles antiguos se nota en el creador de circuitos y en el buscador. Bastaría con actualizar solo la lista de resultados.
- **Pruebas automáticas solo en el navegador del ordenador.** No hay ninguna prueba en un móvil real ni de la parte Kotlin, más allá de que compila en GitHub. Una prueba instrumentada básica (abrir la app, entrar en una carrera, salir) cazaría los cuelgues al arrancar como el de la 3.x.

---

## 7. Online

- **El nombre del piloto es la identidad**, pero no se puede cambiar ni tiene avatar. Con rankings y comunidad, conviene permitir cambiar el nombre (con un límite) y mostrar el casco como avatar.
- **No hay moderación de nombres** de pilotos, circuitos ni campeonatos. Mínimo: un filtro de palabras y un botón "Denunciar" que oculte el contenido a partir de N denuncias.
- **Las salas en directo dependen de que coincidáis conectados.** El evento semanal y los fantasmas lo resuelven mejor, así que daría más peso a eso que a las salas.

---

## Orden en el que lo haría

1. **Portada con "Siguiente paso"** e iconos propios. Mucho impacto con poco esfuerzo.
2. **"Qué cambia"** en reglajes y mejoras, e **informe de carrera**. Mucho impacto y esfuerzo medio.
3. **Igualar el diseño de las pantallas web** con el de las nativas. Impacto medio y esfuerzo medio.
4. **Personalidad de la IA y eventos en carrera.** Mucho impacto y esfuerzo medio.
5. **Temporada como hilo central** y equipo como sumidero de dinero. Mucho impacto y mucho esfuerzo.
6. **Piezas reales** (fase 1 del catálogo). Impacto medio y esfuerzo medio.
7. **Modo Club por mangas.** Impacto medio y esfuerzo medio.
