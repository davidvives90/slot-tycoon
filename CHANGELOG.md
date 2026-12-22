# Historial de cambios

Cada versión publicada tiene aquí su apartado. GitHub crea la *Release* con la APK y estas notas en cuanto cambia el archivo `VERSION`.

## 6.22.0

### Mejorar el coche vuelve a servir
- Desde la 6.19 los rivales copiaban el ritmo de tu coche, así que las mejoras no daban ninguna ventaja. Corregido.
- Cada campeonato pide ahora un nivel de coche fijo. Si el tuyo va por debajo, los rivales se escapan; si va por encima, tienes ventaja.
- La ventana de antes de salir te dice cuánto te falta o te sobra de coche.
- Los rivales aprenden de cómo pilotas (no de tu coche) y de tus resultados, para que se gane o se pierda por poco.

### Rally
- El tramo se ve por fin como un camino de un solo carril en 3D (seguía siendo demasiado ancho).
- En carrera solo ves tu último parcial, el piloto de delante y el de detrás, en vez de una tabla de 10 que tapaba media pantalla.

### Pantalla de carrera
- Clasificación compacta, una línea por piloto. Con 8 coches salen los tres primeros y los que tienes cerca.
- El semáforo ya no queda tapado por la tabla y los avisos no se ponen encima de tu coche.
- Se ven las etiquetas de neumático intermedio (I) y de lluvia (W), que salían en blanco sobre blanco.
- En dragster la posición es sobre 2, no sobre 4. El botón de cambio de carril ya no tapa la carga en curva.
- La clasificación en directo también sale en las carreras online.

### Modo gráfico simple
- Los tramos se dibujan de tierra y la recta de dragster ya no enseña la vuelta oculta.

### Por dentro
- Pruebas automáticas en cada publicación: si fallan, la versión no sale.

## 6.21.0

### Que se entienda
- La ventana de antes de salir explica cada novedad la primera vez que te la encuentras: rally de tramos, eliminatorias de dragster, limitador de potencia, alerones y rivales adaptados.
- Ficha de rivales antes de cada carrera: cómo viene cada uno respecto a tu vuelta ideal (en rojo los que van por delante) y un resumen: con ventaja, muy reñido o duro.
- En los campeonatos fáciles, los rivales que van sobrados también se ajustan, así que los campeonatos iniciales no se escapan.

### Rally
- Polvo detrás del coche, más cuanto más derrapas.
- Crujido de grava en vez de chirrido de neumáticos.
- Zonas de barro en algunas curvas: se ven oscuras, frenan y deslizan.

### Dragster por eliminatorias
- En los campeonatos de dragster, cada ronda es una eliminatoria: semifinal uno contra uno contra el rival más flojo y, si ganas, final contra el ganador de la otra semifinal.
- La clasificación sale del cuadro: campeón, finalista y 3.º/4.º por tiempo.
- Los tiempos de dragster y de los tramos cuentan para los rankings online de cada recta y cada tramo.

### Online
- Las salas pueden ser de rally (crono contra crono, sin verse) o de dragster (pique en paralelo).
- Los rankings incluyen los tramos y las rectas de dragster, con su nombre.

### Correcciones importantes
- Acabar 9.º o 10.º en un rally de 10 pilotos dejaba el dinero estropeado (NaN), y al volver a abrir el juego la partida podía reiniciarse. Arreglado.
- Si una partida ya tenía el dinero estropeado, ahora se repara: nunca se borra.

## 6.20.0

### Circuitos sin pistas que se pisan
- Revisados los 347 trazados (circuitos, versiones ampliadas de los campeonatos y circuitos del mundo). Ninguna parte de la pista pasa por encima de otra si no es por un puente.
- Los circuitos que al reducirse se tocaban se agrandan solos lo justo. Si la vuelta sale bastante más larga, se corren menos vueltas.
- «Ocho del Abuelo» y «Montaña Rusa» ya no se cruzan a nivel: ahora tienen puente.
- «El Laberinto» abre las horquillas para que no se monten sobre la recta.
- Fuera los estrechamientos donde los carriles se cruzaban unos sobre otros.

### Rally
- El tramo es un camino estrecho de tierra con un solo carril y una sola guía.
- Se derrapa mucho y se aguanta bastante más cruzado antes de salirse.
- Un poco menos de velocidad punta que en asfalto (tierra = menos adherencia).
- Corren 10 pilotos crono contra crono. Los parciales te dicen en qué puesto vas.

## 6.19.0

### Rivales que aprietan
- En cada carrera los rivales se ajustan al ritmo de tu coche y van más al límite: más punta, mejor paso por curva y más gas.
- Dificultad progresiva:
  - En los campeonatos fáciles el mejor rival va unos 3-4 % más lento que tu vuelta ideal.
  - En los medios, alrededor de un 1 %.
  - En los más difíciles (GT Mundial, Fórmula…) son más rápidos que tú: hay que pilotar casi perfecto.
- Cada temporada y cada revancha de un campeonato ya ganado lo ponen un poco más difícil.
- Los rivales van más juntos entre ellos, con como mucho un 3 % de diferencia.

### Límites de potencia
- Cada campeonato tiene un límite de potencia en CV por tonelada:
  - Por clase: el coche de serie más potente de la clase +10 %.
  - Monomarca: el coche de serie +15 %.
- Si tu coche mejorado lo pasa, en ese campeonato corre con limitador. Se indica en la ficha y en la lista de campeonatos.

### Portada
- «Siguiente paso» propone el mejor campeonato que puedes correr y aún no has ganado, por calidad y premio, no el primero del calendario.

## 6.18.0

### Conducción de los coches potentes
- Fuera el salto de la guía al entrar o salir de las curvas (6.17): empeoraba la jugabilidad.
- Ahora la dificultad llega por el derrape. En los coches potentes el derrape apenas los frena, así que si vas pasado la cola se sigue abriendo y, si no levantas, te sales por exceso de ángulo.
- Se ve venir y se puede corregir soltando gatillo.
- Lo demás de la 6.17 se mantiene: menos ayuda en horquillas para los potentes, algo menos de agarre en ellos y circuitos de Fórmula más grandes.

## 6.17.0

### Coches potentes más difíciles
- Como en un Scalextric de verdad, si entras demasiado rápido en una curva la guía salta del carril, aunque el coche no vaya cruzado.
- El margen es menor cuanto más potente es el coche:
  - Un GT o un prototipo a fondo en una horquilla se va fuera.
  - Un clásico perdona más.
- El agarre extra de las curvas cerradas (pensado para coches lentos) casi no ayuda a los potentes.
- Los coches potentes tienen algo menos de agarre relativo, se cruzan antes y aguantan menos cruzados.
- Las mejoras de imán y neumáticos dan algo menos de agarre: ya no se puede ir a fondo en todo el circuito con un coche mejorado al máximo.

### Circuitos de Fórmula más grandes
- La Fórmula corre en circuitos más grandes, con vueltas de unos 30 s, y menos vueltas por carrera (de 3 a 5).
- Los circuitos de prototipos y GT también son algo más grandes (vueltas de unos 21-25 s).
- Los campeonatos personalizados y las carreras rápidas de Fórmula también apuntan a vueltas de unos 30 s.

## 6.16.0

### Puesta a punto más limpia
- La puesta a punto solo enseña lo que puedes cambiar en ese coche: imán, desarrollo y, si los tiene, alerones. Los neumáticos y el combustible salen de aquí.
- Alerones: GT, prototipos, fórmulas y dragster ajustan delantero y trasero desde el nivel 3. Rally y raid ajustan solo el trasero, desde el nivel 5. Si no se pueden tocar, no aparecen.
- Corrección: los surcos y los alerones se guardaban, pero no llegaban a la carrera. Ahora sí cuentan.

### Ventana antes de salir
- Al pulsar «Clasificar» o «¡A la parrilla!» sale una ventana rápida con la previsión del tiempo por vueltas, en hasta 8 bloques de sol o lluvia.
- En la misma ventana eliges el neumático (seco: blando, medio o duro, slick o con surcos; mojado: intermedio o lluvia) y el de clasificación.
- Avisos claros: «¡Ojo, llueve!» si sales con slicks en mojado, cuándo va a llover y si llevas neumático de agua en seco.
- El combustible solo aparece en carreras con repostaje.
- En Entrenar, el neumático se elige en la propia pantalla.

## 6.15.0

### Dragster
- Las rectas ya solo se ven rectas: la vuelta a la parrilla va oculta bajo el tablero.
- Distancias: 1/4 de milla, media milla, milla entera y 2 millas bestial.
- 8 dragsters nuevos con muchísima potencia, ruedas traseras gigantes, delanteras finas y alerón altísimo: Top Fuel, Nitro Rail clásico, Top Alcohol, Super Comp, Pro Mod, Jet Afterburner, Junior y Fuel Altered.
- Árbol de luces completo: rojo para prepararse, se encienden los ámbar de uno en uno y verde. Antes el semáforo no se veía.
- Campeonatos nuevos: Dragster Júnior y Top Fuel Scalextric (ahora con dragsters de verdad).

### Reglaje
- Alerones delantero y trasero para GT, prototipos, fórmulas, rally, raid y dragster, desde el nivel 3 de piloto.
- Delantero alto: entra mejor en curva, pero la cola se va antes. Trasero alto: derrapa menos y aguanta más cruzado. Los dos restan velocidad punta.

### Agarre y neumáticos
- El agarre manda también en recta: con el neumático gastado, con lluvia o con el coche dañado acelera menos y no llega a la misma punta.

### Correcciones
- El fantasma del entrenamiento en dragster ya no da error al repetir.

## 6.14.0

### Rally de tramos (tierra)
- 5 tramos nuevos de tierra, de salida a meta (unos 50-60 s): Pinar, El Cortal, Sierra, La Rambla y Volcán. Mucho más curvados, con curvas largas y horquillas.
- La pista es de tierra de verdad: sin bordes de plástico ni pianos, con roderas y un solo carril.
- En tierra se derrapa mucho más: la cola se abre antes y con más ángulo, y hay más margen antes de salirse.
- Los neumáticos de rally agarran más en tierra que los de circuito.
- Crono contra crono: los rivales corren el tramo a la vez pero no se ven. Cada ~10 s hay un parcial con tu puesto y la diferencia con el mejor.
- Campeonatos nuevos: Rally de Tierra Novel, Nacional de Tramos y Raid por Tramos.

### Dragster
- Rectas de 1/8 de milla, 1/4 de milla y media milla, con meta al final de la recta.
- Árbol de luces ámbar → verde. Cuenta tu tiempo de reacción y, si sales antes, luz roja.
- Si aprietas a fondo con el coche parado, las ruedas patinan: hay que dosificar la salida.
- Al acabar ves el ET, la velocidad en meta y la reacción.
- Campeonatos nuevos: Drag de Calle, Drag GT y Top Fuel Scalextric.

### Elegir disciplina
- En Entrenar y en Campeonatos eliges Circuito, Rally o Dragster.
- Los tramos y el dragster no tienen clasificación: se va directo a la carrera.
- En entrenamiento, al acabar el tramo o la pasada vuelves a la salida para repetir, y se guardan tus récords.

## 6.13.0

### Online
- La pantalla Online va por pestañas: **Jugar** (salas, salas abiertas, retos), **Evento** (semanal), **Récords** (ranking y mis puestos) y **Cuenta**.
- Guardado en la nube 100 % automático: al acabar cada carrera, cada 2 minutos si hay cambios y al salir del juego.
- Salida a la vez: los móviles sincronizan su reloj con el servidor, así el semáforo se apaga a la vez para todos.
- Los coches rivales ya no se quedan congelados al salirse: vuelven a la pista y siguen moviéndose.
- La posición del rival se corrige según el retraso de la red y sin saltos.
- Ves los tiempos por vuelta, mejor vuelta y sectores de los demás.
- Al acabar, se espera a que lleguen todos (máximo 25 s) y sale la hoja de resultados completa, como en una carrera normal: clasificación, ritmo, sectores y telemetría.

### Neumáticos
- Desgaste mucho más marcado. El blando queda al 10 % en 5 vueltas, el medio en 8 y el duro en 12.
- Por debajo del 15 % de vida el agarre cae en picado. El marcador muestra la vida que queda.
- En seco eliges **slick** o **con surcos**. Con surcos agarra un 3 % menos, dura un 10 % más y va algo mejor con agua.
- Los de mojado se separan: **Intermedio** y **Lluvia**.
- Reglamento por campeonato: los clásicos y algunos turismos exigen surcos; fórmulas y prototipos, solo slicks.
- Los coches de rally y raid llevan neumático de rally, siempre con surcos.
- Toda la explicación está detrás del botón «?».
- En carreras con reparaciones, la IA entra a cambiar neumáticos cuando están gastados.

## [6.12.0] - 2026-12-18

### English
- El juego está disponible en inglés. Nuevo ajuste «Idioma / Language» en Ajustes.
- La primera vez se elige solo según el idioma del móvil: español (también catalán, gallego y euskera) o inglés.
- Están traducidos unos 1.700 textos: menús, campeonatos, taller, carrera, resultados, online, avisos, consejos y pantallas web (creador de circuitos, buscador…).
- Cómo funciona: el juego sigue escrito en español y se traduce al mostrarlo, con un diccionario común para el motor y la app (`lang_en.json`). Los textos construidos con números o nombres se traducen por frases.
- Los nombres de coches, pilotos, equipos y patrocinadores no se traducen.

## [6.11.0] - 2026-12-18

### Online
- **Salas públicas:** al crear una sala puedes hacerla pública. Aparece en «Salas abiertas» y cualquiera puede entrar sin código.
- **Retos entre amigos:** en la tabla de tiempos, en tus vueltas con sombra, «Retar a un amigo» genera un código (SR…) y lo comparte por WhatsApp o donde quieras. Tu amigo lo escribe en «Aceptar un reto» y corre contra tu sombra.

### Compartir vídeo
- La repetición del final se graba en vídeo, con el 3D y el marcador. En los resultados, «Compartir vídeo del final» abre el menú de compartir del móvil.
- Para tener vídeo en todas las carreras, pon «Repetición del final: Siempre» en Ajustes.

### Mando Bluetooth
- Los mandos de consola con gatillo analógico funcionan: el gatillo derecho acelera (si el mando no tiene, el stick izquierdo hacia arriba) y A o R1 es BOXES.

### Sonido
- Nuevo «Estilo de sonido» en Ajustes:
  - **Slot real:** el zumbido agudo del motor eléctrico, que sube con la velocidad y se carga con el gatillo; el siseo de las trencillas (crepita si están gastadas); el «tac» de las juntas entre piezas; y el murmullo de club.
  - **TV:** motor de coche de carreras.
  - **Mezcla:** los dos.

### Primeros pasos
- El menú se abre poco a poco para no abrumar al empezar:
  - Carrera rápida, Logros y Fotos tras la primera carrera.
  - Reto del día tras 2 carreras.
  - Online tras 3.
  - Crear circuito tras 5.
  - Equipo tras 8, o al ganar un campeonato.
- La portada dice qué se abre después y avisa cuando hay algo nuevo. Si ya llevas esas carreras, no cambia nada.

### Economía
- Premios de carrera un 15 % más bajos y premio de campeón un 20 % más bajo.
- Repetir un campeonato ya ganado paga el 45 %, antes el 60 %.
- Los neumáticos se gastan más y hay mandos que comprar, así que el dinero vuelve a tener valor.

## [6.10.0] - 2026-12-18

### Neumáticos y meteorología
- Cinco neumáticos para elegir: slick blando, medio y duro, rayado (intermedio para pista húmeda) y tacos (lluvia, barro y nieve). Con la pista mojada los slicks pierden hasta un 30 % de agarre.
- Las carreras de campeonato traen previsión del tiempo: seco, lluvia toda la carrera, chaparrón a mitad o pista que se seca. Se ve en la ficha de la carrera y en la puesta a punto, con las vueltas en que lloverá.
- Durante la carrera la pista se moja y se seca poco a poco. El marcador muestra la humedad y avisa si llevas el neumático equivocado; la radio avisa una vuelta antes de que llueva.
- Desde 4 vueltas se puede parar en BOXES a cambiar neumático en cualquier carrera. La IA cambia a lluvia y vuelve a slicks cuando toca.
- Nuevo formato de manga «Dos compuestos»: hay que usar dos compuestos de seco distintos. Si no, +20 s. No se aplica si llueve.
- El desgaste se nota más según avanza la carrera: un 40 % más de degradación, hasta −22 % de agarre con el neumático gastado, y el derrape gasta bastante más.
- La lluvia ya no llega por sorpresa: va en la previsión.

### Mandos
- Nuevo apartado «Mando» en Ajustes, con seis mandos:
  - Mando de caja.
  - Resistencias de 25 Ω (agresivo), 45 Ω y 90 Ω (suave).
  - Electrónico de 2 ruedas: sensibilidad y freno regulables.
  - Electrónico de competición: además, choke y antipatinaje.
- Cada mando cambia cuándo entra la potencia y cuánto frena.

### Curvas cerradas
- Las horquillas agarran bastante más. En Montecarlo, con el Superkart, a un 37 % de potencia ya no derrapa y a un 44 % derrapa un poco. Antes se salía a partir del 30 %.
- Los récords anteriores se hicieron con el agarre antiguo.

### Rankings mundiales
- Todos los tiempos registrados en una tabla. Cada cabecera filtra por circuito, clase, potencia y carril; por defecto se ve todo.
- Al tocar una fila se ven los reglajes y se puede correr contra la sombra.
- El circuito de la sala privada se elige ahora en su propia tarjeta.

### Errores corregidos
- Curvas peraltadas: la base gris de la pista quedaba por encima del asfalto y la curva se veía de otro color.
- La lluvia no empezaba a caer hasta que se apagaba el semáforo.
- En los resultados, la última columna (puntos y punta) quedaba demasiado justa.

## [6.9.0] - 2026-12-17

### Resultados como una hoja oficial
- Sin podio animado: al acabar se va directo a los resultados.
- Clasificación primero, con tiempo total, intervalo con el de delante, diferencia con el líder y puntos. Los doblados salen como «+1 vuelta».
- Tabla de ritmo: vuelta rápida, vuelta media, velocidad media y punta.
- Tabla de mejores sectores. El mejor de la carrera sale en morado.
- Los tiempos de más de un minuto salen en formato reloj (1:05.432) en todo el juego.

### Tu nombre
- En carrera, clasificaciones, standings y la marca encima de tu coche sale tu nombre de piloto, no «Tú».
- Online pide un nombre de piloto antes de crear la cuenta. Quien aparecía como «Tú» o «Piloto 1234» puede poner el suyo, y ese cambio no gasta el cambio de nombre de cada 30 días.
- Cambiar el nombre en el perfil también lo cambia online si allí tenías uno provisional.

### Online
- «Guardando en la nube…» ya no se queda en bucle. Las peticiones tienen un límite de 20 s y la pantalla controla bien varias tareas a la vez.
- Evento semanal: cuenta cualquier vuelta limpia, también la primera. Antes solo subía desde la segunda y tu mejor vuelta local podía no llegar al ranking.
- Se ve tu tiempo en la nube si es distinto del local, y un aviso si llevas el pulsador o la frenada automática, porque con ayudas no cuenta.
- Monomarca: el evento semanal y las salas privadas monomarca usan el mismo coche de serie para todos. Solo cuentan los reglajes de cada uno y el pilotaje. Nuevo botón «Reglajes» para prepararlo.
- El filtro por categoría de los rankings no llegaba a aplicarse.

### Taller
- Coche del equipo: el equipo lo desarrolla del nivel 1 al 5 con tus resultados. Cada carrera de campeonato suma puntos (25 si ganas, 18 si eres 2º…) y con 100 el equipo le monta más mejoras.
- Coche de alquiler o de equipo: el taller enseña sus mejoras y deja hacer el mantenimiento.
- Si tienes el potencial lleno, «Quitar» retira un nivel de una mejora, devuelve la mitad de lo que costó y deja sitio para otra.
- El taller ya no se queda en blanco si falla algo.

### Otros
- El mensaje de la salida («Puedes apretar ya…») era azul oscuro sobre la pista y no se leía. Ahora es blanco con sombra.
- Al comprar un coche de una categoría sin campeonatos desbloqueados, el juego te dice cuál tienes que ganar antes. Por ejemplo, un Fórmula necesita podio en Fórmula Clásica.

## [6.8.3] - 2026-12-17

### Derrape
- Zona de trazada limpia: si entras en la curva hasta un 6 % por encima de su velocidad límite, el coche no se cruza. Solo arrastra: pierde un poco de velocidad y gasta algo más de neumático.
- Por encima de esa zona, el ángulo crece poco a poco: si te pasas un poco, derrapa un poco. Solo se cruza de verdad cuando entras muy rápido.

### Errores corregidos
- Las mangas sprint (55 % de las vueltas) mostraban en el campeonato las vueltas de una carrera normal: ponía 6 y se corrían 3.
- La telemetría no salía si tu vuelta rápida era la primera, algo habitual en los sprints de 3 vueltas.

## [6.8.2] - 2026-12-17

### Botón pulsador
- Ya no frena solo. Antes, con el botón pulsado, un limitador cortaba el gas antes de cada curva y se podía dar la vuelta sin soltar. Ahora es todo o nada: pulsado es gas a fondo y hay que soltar para frenar.
- Única ayuda: el coche aguanta un 15 % más cruzado antes de salirse.
- Como ayuda menos, el premio y la XP bajan un 5 % (antes un 15 %). La frenada automática sigue en −15 %. Las vueltas con pulsador siguen sin contar para los rankings.

## [6.8.1] - 2026-12-16

### Errores corregidos
- **Cierre al deslizar la lista de campeonatos.** Los campeonatos del calendario se repetían en su sección y la lista tenía dos elementos con la misma clave, lo que cerraba la app. Revisadas también otras listas con claves que podían repetirse (avisos del campeonato y fichajes del equipo).
- **«Buscar campeonatos» no abría nada:** la pantalla se abría por detrás de la capa nativa.
- **Taller y puesta a punto del campeonato:** trabajan sobre el coche inscrito en el campeonato, no sobre el coche activo del garaje. Antes los reglajes del campeonato se guardaban en el coche equivocado y no se aplicaban en carrera.

### Derrape
- El ángulo que se ve es un 30 % menor que el físico: se cruzaba demasiado a la vista.
- El ángulo físico baja otro 5 % (un 15 % menos que en la 6.7).

## [6.8.0] - 2026-12-16

### Fluidez
- **Nuevo ajuste «Fluidez»:** Automático (recomendado), 60 fijos o Máximo.
  - En automático, si el móvil no aguanta 120 imágenes por segundo estables (por ejemplo, si va y viene entre 80 y 120), el juego se fija en 60 exactas.
  - El movimiento se ve más uniforme y gasta menos batería.

### Conducción
- Los coches derrapan algo menos:
  - Abren la cola un poco más tarde (a partir de un 5,5 % por encima del límite, antes un 4 %).
  - Con un 10 % menos de ángulo.
- Al encenderse el semáforo, un aviso dice qué tipo de salida hay:
  - Salida normal: puedes apretar antes, sin penalización.
  - Salida pro: espera al verde.

### Reglajes y taller
- **Reglajes más sencillos:**
  - Cada circuito se presenta por su tipo (técnico, de velocidad punta, de aceleración o mixto) con lo que conviene.
  - Cada ajuste tiene una recomendación (por ejemplo, «imán bajo, +1 a +2»).
  - El compuesto se recomienda según las vueltas de la carrera.
  - Ya no hay décimas por cada ajuste.
- **Taller:** descripción corta con la pieza montada y, con el banco de pruebas, cuánto gana por vuelta.

### Gatillo
- Se quita el texto de ayuda bajo el gatillo.

## [6.7.0] - 2026-12-16

### Menús
- Las tarjetas de la portada crecen con el texto: los subtítulos (campeonato en curso, «Hecho ✓», puntos por repartir…) ya no se cortan, aunque el móvil use letra grande.
- Lo mismo en los botones principales y en las opciones de los reglajes.

### Resultado de la carrera
- **Análisis en datos.** Cada línea muestra tu dato, la referencia y la diferencia, en verde si ganas y en rojo si pierdes:
  - vuelta rápida;
  - ritmo por vuelta frente al ganador;
  - cada sector;
  - salidas por curva;
  - agarre final del neumático.
- **Telemetría de la vuelta rápida.** Compárala con la de cualquier rival:
  - gráfica de velocidad y de gas con las curvas marcadas;
  - tabla por curva con la velocidad mínima, el gas medio y dónde se suelta el gatillo antes de entrar.

### Control
- **El gatillo pulsado es ahora un botón redondo** (verde mientras aceleras) en lugar de la barra.
- **Cuenta como ayuda:**
  - Un limitador no deja pasar del 95 % de la velocidad límite de cada curva, porque con un botón no se puede dosificar.
  - Con ayudas (pulsador o frenada automática) se cobra un 15 % menos de premios y XP, y las vueltas no cuentan para los rankings mundiales ni el evento semanal.

## [6.6.1] - 2026-12-16

### Online
- **Cambiar el nombre del piloto** desde Online:
  - Una vez cada 30 días.
  - Entre 3 y 20 letras.
  - Sin palabras malsonantes (se comprueba en el móvil y en el servidor).
- Al sincronizar el perfil ya no se cambia el nombre.
- **El casco es tu avatar:** sale junto a tu nombre y junto al de cada piloto en los rankings.
- **Denuncias:**
  - Se pueden denunciar circuitos y campeonatos de la comunidad, y nombres de piloto inapropiados.
  - Con 3 denuncias, el circuito o campeonato deja de mostrarse.
  - Las listas ocultan también los nombres malsonantes.

## [6.6.0] - 2026-12-16

### Menús
- **Portada nueva:**
  - Tarjeta «Siguiente paso» con lo que toca hacer ahora: comprar coche, tutorial, seguir el campeonato, repartir puntos o la próxima cita del calendario.
  - Cuatro accesos grandes: Correr, Garaje, Piloto y Online. El resto, en «Más».
- **Iconos propios** en lugar de emoji en la portada y en los botones de carrera.
- **Campeonatos:** cada sección dice cuál es el siguiente que se desbloquea y qué hace falta.
- Las pantallas web (creador de circuitos y de campeonatos, buscador, vitrina) tienen ya el mismo estilo que las nativas.

### Temporada
- **Calendario con divisiones** (Bronce, Plata, Oro y Élite):
  - Unas 4 citas de campeonato, una resistencia y el evento semanal online.
  - Los puestos dan puntos. Al acabar el calendario cobras un bonus y subes o bajas de división.
  - Cada división sube los premios.

### Información
- **«Qué cambia» en los reglajes:** vuelta estimada y lo que gana o pierde cada ajuste (imán, piñón, compuesto). También dice qué compuesto conviene para las vueltas de la carrera.
- **Taller con piezas reales:** cada nivel muestra la pieza montada y la siguiente. Con el banco de pruebas del equipo, también cuánto gana por vuelta en tu próximo circuito.
- **Informe de carrera** en el resultado:
  - Tu vuelta rápida frente a la mejor.
  - Lo que pierdes por vuelta con el ganador.
  - El sector donde más pierdes.
  - En qué curvas te saliste.
  - Cómo acabó tu neumático.
- Los nombres de circuito ya no muestran la escala («×1,27»).

### Carrera
- **Marcador en dos capas:**
  - Fijo: posición, vuelta y gatillo.
  - Los sectores y la lista de rivales salen al tocar la pista y al pasar por meta.
  - Minimapa más discreto.
  - Hay un ajuste para verlo todo siempre.
- La lista de rivales muestra el compuesto de cada uno (B/M/D) y su carácter (AGR, MET, NER, VET).
- Aviso cuando tu neumático pierde agarre.
- **Eventos en carrera:** aceite en una curva durante 2 vueltas y lluvia que empieza a mitad de carrera.
- **Rivales con más carácter:**
  - El veterano cuida los neumáticos.
  - El agresivo los machaca.
- **Dificultad adaptativa** dentro de cada campeonato: si ganas con mucha ventaja, los rivales mejoran un poco; si vas último, aflojan.
- **Modo Club:**
  - 4 mangas de 90 segundos.
  - Cada piloto corre una manga en cada carril.
  - Gana quien suma más vueltas.
  - Tres campeonatos: Clásicos, Turismos y GT.

### Equipo
- **Instalaciones:**
  - Túnel de viento: +0,6 % de punta por nivel.
  - Simulador: +25 % de XP por nivel.
  - Banco de pruebas: tiempo por vuelta de cada mejora.

### Comunidad
- Filtro de palabras malsonantes al publicar circuitos y campeonatos.
- El buscador solo repinta la lista al cambiar un filtro.

## [6.5.0] - 2026-12-16

### Control
- Nuevo ajuste «Gatillo pulsado (todo o nada)»: al tocar vas al 100 %; al soltar, la potencia cae en una fracción de segundo (frenada fuerte pero progresiva).

### Neumáticos
- Los compuestos se degradan vuelta a vuelta. El blando gana hasta unas 6 vueltas, el medio entre 7 y 14 y el duro a partir de 15.
- Los rivales eligen el compuesto según la distancia de la carrera.
- El indicador de neumático muestra el compuesto y el agarre real.
- Neumático de clasificación para GT, prototipos y fórmula: +6 % de agarre en la vuelta rápida, pero se destroza en 2-3 vueltas. Se activa en los reglajes.

### Campeonatos
- Ya no se llaman «mundiales» los que se corren en circuitos de casa:
  - Rally Élite
  - Gran Premio de Fórmula
  - Copa Rally Élite
  - GT Challenge
  - Hypercar Resistencia
- Buscador de campeonatos con filtros: oficiales, míos o de la comunidad; categoría; potencia máxima; tipo; «con mis coches»; nombre o coche.
- Campeonatos de la comunidad: publica los tuyos con un código, guarda los de otros (con la economía recalculada) y valóralos de 1 a 5 estrellas.

### Documentación (aún no en el juego)
- docs/COMPONENTES_SLOT.md: catálogo de neumáticos, motores, piñones, imanes, chasis, guías, llantas y mandos reales del mundo del slot.
- docs/CRITICA_JUEGO.md: crítica del juego y propuestas.

## [6.4.0] - 2026-12-15

### Sensaciones en pista
- Chispas de la trencilla bajo la guía (más con el corte de corriente o al apurar en curva) y lluvia de chispas en los golpes.
- Humo de neumáticos y marcas de goma en el asfalto al derrapar; agua levantada con lluvia y tierra al salirse.
- Daños visibles: arañazos y abolladuras en la pintura, el barniz pierde brillo, humo del motor y carrocería floja si el coche está muy tocado.
- La cámara tiembla en los golpes y el móvil vibra cada vez más fuerte cuanto más se va la cola.
- Sonido de motor propio de cada categoría (karts, camiones, clásicos, turismos, rally, GT, prototipos y fórmula); el motor y el piñón mejorados suenan más bravos.
- Charcos en la pista con lluvia que reflejan el cielo y los focos.

### Podio
- Al terminar una carrera, podio en 3D con los tres primeros coches, confeti y, si has subido, tu piloto con su casco (y el trofeo si has ganado).

### Creador de circuitos
- El plano dibuja las ranuras, las trencillas y las juntas de cada pieza.
- Circuitos de la comunidad: publica tus circuitos con un código, busca por nombre o código y descarga los más jugados o los nuevos. Cada circuito compartido tiene su ranking mundial y sus sombras.

### Garaje
- Nueva vitrina 3D (botón «Vitrina»): el coche gira en una plataforma, se puede girar con el dedo y la decoración se cambia viéndola sobre el modelo.
- Las mejoras se ven: escape deportivo (motor 2+) o de competición (motor 4+), llantas doradas (neumáticos 3+) y coche rebajado (chasis).

### Evento semanal (Online)
- Cada semana un circuito, una categoría y un coche de serie iguales para todos, con carril y condiciones fijos. Gana la vuelta más rápida.
- Premios al acabar la semana según tu puesto (de 300 € a 6000 € y XP), que se cobran al abrir Online.

## [6.3.1] - 2026-12-15

### Salida pro
- Los rivales ya no arrancan en el mismo instante del verde: cada uno tarda entre 0,2 y 0,6 s en reaccionar (los pilotos más hábiles suelen reaccionar algo antes). Una buena reacción tuya ya se traduce en ganar posiciones en la salida.

## [6.3.0] - 2026-12-15

### Jugabilidad
- Mando vertical un 25 % más largo, para dosificar mejor el gatillo.
- En carrera ya no se avisa de cada vuelta ni de tus récords: solo sale la **vuelta rápida** de la carrera (de cualquier piloto), en un aviso morado más arriba, bajo el marcador.
- Los récords del circuito y el puesto en el ranking mundial conseguidos en carrera se muestran al terminar, en el resultado.
- Pantalla de carga al entrar en pista (carrera, clasificación, entrenamiento, reto y online) con el nombre del circuito y un consejo, en lugar de la pantalla en blanco.

### Rendimiento
- El minimapa guarda el trazado ya dibujado y se repinta a 30 fps.
- El mensaje central solo se escribe en pantalla cuando cambia.

## [6.2.1] - 2026-12-15

### Rendimiento (misma estética de maqueta tilt-shift)
- El marcador se actualiza como máximo 10 veces por segundo, o al instante si cambia la vuelta, la posición, el sector o el estado de boxes; además solo se toca la página cuando un valor cambia de verdad.
- Sombras fijas: el mapa de sombras (1024×1024) se calcula una vez al montar el circuito y solo se rehace si el sol se mueve en las carreras de resistencia. Su encuadre se ajusta exactamente al tablero visto desde el sol.
- Los coches ya no recalculan sombras en cada fotograma: llevan su sombra de contacto y una sombra alargada del sol, mucho más barata.
- Sin sombras en objetos pequeños (postes, neumáticos, rocas, público, patas de carteles).
- Menos llamadas de dibujo (de ~170 a ~95): piezas de cada coche fusionadas por material (las ruedas siguen girando), todas las farolas en una sola malla por material y los raíles, ranuras y goma de todos los carriles fusionados.
- Resolución interna limitada a 1,5x (alto), 1,25x (medio) y 1x (bajo), y antialiasing 2x en alto.
- Desenfoque tilt-shift más barato: dos pasadas gaussianas a media resolución en lugar de 20 muestras por píxel a resolución completa.
- Cámara y marcadores sin crear objetos nuevos en cada fotograma (menos parones del recolector de basura).
- Se precompilan todos los materiales al cargar, incluidos los del desenfoque, y la sombra de cada coche.

## [6.2.0] - 2026-12-15
### Online (nueva pantalla 🌍)
- **Cuenta online** con el nombre de tu piloto, sin correo ni contraseña:
  - Un código de recuperación privado (SR1-…) te deja seguir la partida en otro móvil.
- **Guardado en la nube**:
  - La partida se sube sola tras cada carrera (como mucho cada 2 minutos) y también con «Guardar ahora».
  - Se recupera con el código.
- **Rankings mundiales** por circuito y carril, con filtro de clase. De cada jugador se guarda su mejor vuelta con:
  - coche, clase y carril
  - reglajes (neumático, imán, desarrollo) y mejoras
  - fecha y nivel del piloto
- **Tus vueltas se suben solas** cuando mejoras tu marca con un coche y un carril, en entrenamiento, clasificación, carrera y reto diario.
  - Las de entrenamiento llevan su sombra.
  - Al subir, el juego te dice tu puesto mundial.
- **Mis puestos**: tu posición en cada circuito y carril.
- **Sombras en entrenamiento**: un botón alterna entre:
  - tu mejor sombra con este coche
  - tu mejor sombra total
  - la sombra del récord mundial del circuito y carril
  - sin sombra
- **Desde el ranking** puedes correr contra la sombra de cualquier jugador.
- **Carreras en directo** de 2 a 4 jugadores:
  - Sala privada con código de 4 letras y salida sincronizada con semáforo.
  - Cada uno corre con su coche y ve los de los demás en tiempo real.
- **Servidor**: Supabase. La app pide permiso de Internet por primera vez; sin conexión, el juego funciona igual.

## [6.1.0] - 2026-12-15
### Resistencia (nueva copa 🌙)
- **Tres carreras de «24 horas» reducidas**: Turismos (5 min reales), GT (7 min) y Prototipos (8 min).
- **Reloj de carrera**: empieza a las 15:00, se pone el sol, llega la noche y vuelve a amanecer. La luz 3D cambia sola (cielo, sol, sombras, farolas y faros).
- **Lluvia variable**: uno o dos chaparrones por carrera. El asfalto brilla mojado y el agarre baja.
- **Neumáticos**:
  - Los de seco pierden un 22 % de agarre con lluvia.
  - Los de lluvia van algo peor en seco y se gastan mucho más.
  - Se eligen en boxes con el panel que aparece al pulsar BOXES. Los rivales también cambian según el tiempo.
- **Relevos**:
  - Cada turno al volante tiene un máximo (un 36 % de la carrera). Si te pasas: +5 s cada 20 s.
  - En boxes marca «Relevo» y tu compañero de equipo (o un piloto reserva) conduce tu coche. Puedes acelerar el tiempo ×2 o ×4.
  - Para volver al volante pulsa 🔁 VOLANTE: entra en boxes y te devuelve el coche.

### Piloto
- **Ficha ampliada**: poles, vueltas rápidas, 24 horas ganadas, relevos y las categorías en las que eres campeón.
- **22 hitos con recompensa**: carreras, victorias, podios, títulos, poles, vueltas rápidas, 24 horas, relevos, némesis, récords, nivel y reputación.
- **Palmarés** con todos tus podios de campeonato.
- **Récords por circuito**: cada uno con el coche y el carril con los que se hizo.

## [6.0.1] - 2026-12-15
### Carrera
- **Salida pro** (Ajustes):
  - El semáforo acaba en verde.
  - Si aprietas el gatillo con la luz roja, es salida en falso: +3 s en carrera y aviso en entrenamiento o clasificación.
  - Al salir verás tu tiempo de reacción.
- **Entrenamiento y clasificación ya no gastan componentes**: neumáticos, trencillas y daños solo se gastan en carrera.

## [6.0.0] - 2026-12-15
### Carrera profesional
- **Tu piloto** (nueva pantalla 🧑‍🚀 Piloto):
  - Nombre, dorsal y casco con tus colores, que se ve en 3D.
  - Nivel, experiencia, reputación y estadísticas: carreras, victorias, podios y títulos.
- **Experiencia**: en cada carrera, más si ganas, haces la vuelta rápida o no te sales. También al acabar campeonatos y con vueltas limpias en entrenamiento.
- **Seis habilidades de 0 a 5**: cada nivel de piloto da un punto para repartir.
  - Frenada tardía: +3,5 % de frenada por nivel.
  - Gatillo fino: +5 % de margen antes de salirte y menos derrape, por nivel.
  - Recuperación: vuelves a pista un 10 % antes por nivel.
  - Gestión: −6 % de desgaste de neumático y −5 % de combustible por nivel.
  - Salidas: +8 % de empuje los primeros 2,5 s por nivel.
  - Lluvia: menos pérdida de agarre en mojado.
- **Contratos con equipos**: nueve equipos, uno por categoría, que se abren según tu reputación.
  - Te dan coche con mejoras, que no se puede vender ni modificar.
  - Pagan inscripciones y un sueldo por carrera.
  - Te ponen un objetivo de temporada (podio o victoria) con prima.
  - Al acabar la temporada devuelves el coche. Si no cumpliste el objetivo pierdes reputación.
- **Reputación**: sube al acabar campeonatos en el podio o en la mitad alta, más en categorías altas.
- **Némesis por categoría**: un rival fijo con nombre y estilo propio en cada clase.
  - Siempre corre tus campeonatos de esa clase, con mejor coche y algo más de nivel.
  - Lanza la pulla antes de la carrera y aparece marcado en la clasificación.
  - Lleva un historial de duelos contigo, y ganarle da experiencia extra.
- **La personalidad de los rivales se nota al volante**: los agresivos apuran más la frenada y los especialistas en lluvia pierden menos agarre en mojado (nuevo estilo).
- **Equipo técnico más útil**:
  - El mecánico también acelera los boxes un 25 % o un 50 %.
  - El ingeniero también afina los reglajes: +1 % o +2 % de agarre.
- **Resultados**: muestran la experiencia, el sueldo del equipo y el duelo con tu némesis. El final de campeonato muestra la reputación, el objetivo del equipo y el balance con la némesis.

## [5.5.0] - 2026-12-15
### Carrera
- **Aviso flotante de vueltas**: al cruzar la meta aparece «Quedan N vueltas», y «¡ÚLTIMA VUELTA!» en rojo, con pulso, sonido y vibración. Solo en carreras por vueltas.
- **Nueva disposición de mandos (Vertical, la predeterminada)**:
  - El gatillo es vertical y ocupa un cuarto de la altura de la pantalla, en la esquina inferior derecha (izquierda en modo zurdo). Se acelera hacia arriba.
  - La velocidad, el gatillo, la carga en curva y el neumático van en dos tarjetas encima del gatillo.
  - El botón BOXES y el combustible van en la esquina contraria, para pulsarlos con la otra mano sin soltar el gatillo.
  - La pista ocupa ahora toda la pantalla bajo el marcador.
- **Ajustes → Mandos en carrera**: Vertical u Horizontal (la barra clásica).

## [5.4.0] - 2026-12-15
### Cámaras
- **El coche va más abajo en pantalla y se ve la pista por delante**:
  - Seguimiento y TV ya no se quedan rezagadas detrás del coche, que antes acababa por delante del centro de la pantalla.
  - La cámara sigue al coche de cerca y mira por delante según la velocidad: hasta 0,6 unidades de pista hacia arriba de la pantalla y menos hacia los lados, porque la pantalla es vertical.
  - Las curvas se ven venir con tiempo.

### Velocidades y prototipos
- **Velocidades a escala real por clase** (las de las pantallas son en reposo y sin mejoras):

| Clase | De serie | Con todas las mejoras |
|---|---|---|
| Prototipos | 296–361 km/h | hasta unos 440 |
| GT | 270–288 | hasta unos 350 |
| Fórmula | 327–365 | hasta unos 450 |
| Clásicos | 139–197 | — |
| Karts | 92–131 | — |
| Camiones | 122–132 | — |

- **Prototipos más potentes y nerviosos**: un 8 % más de punta y aceleración con el mismo agarre. Además derrapan antes y se van más fácilmente si fuerzas en curva.
- **Circuitos de prototipos recalibrados** para que las vueltas sigan rondando los 18,5 s.

## [5.3.1] - 2026-12-15
### Boxes
- **Nuevo botón 🔧 BOXES** encima del gatillo, en las carreras con repostaje o reparaciones:
  - Al tocarlo, el coche frena solo y se para en la zona PIT, justo después de la meta.
  - Reposta y se repara él solo, y cuando termina avisa con «¡Listo! Acelera para salir».
  - Muestra la distancia a la entrada y parpadea cuando te queda poco combustible o el coche está tocado.
  - Se cancela volviendo a tocarlo.
- **Zona PIT visible en 3D** (franjas amarillas, líneas de entrada y salida y carteles «PIT») y también en 2D en las carreras con reparaciones.
- **Textos actualizados**: los avisos y la ficha del campeonato explican el botón.

## [5.3.0] - 2026-12-14
### Correcciones
- **Coches en la parrilla desde el principio**: todos los coches se crean y se preparan antes de la salida, y el semáforo no empieza hasta que la escena ya se ha dibujado. Así no aparecen con retraso.
- **Semáforo en Entrenamiento y Reto diario**: el tiempo ya no corre nada más entrar, sino que empieza cuando se apaga el semáforo.
- **Circuitos con puentes**: desde la 5.1.0, una función de los gráficos 3D pisaba a otra del cálculo de los puentes. En esos circuitos la carrera podía quedarse congelada en el semáforo, sobre todo con gráficos 2D. Ahora la compilación se detiene si dos archivos repiten un nombre, para que no vuelva a pasar.

### Ajustes
- **Contador de FPS** opcional, discreto, en la esquina inferior izquierda. Cambia de color según el rendimiento: verde a 50 o más, amarillo a 30 o más y rojo por debajo.
- **Calidad gráfica Baja / Media / Alta**:
  - Baja: resolución normal y sin antialiasing, texturas a la mitad de tamaño, sombras simples, sin desenfoque, sin hierba alta, flores ni piedras, menos árboles, arbustos y neumáticos. Dibuja unos 180.000 triángulos frente a unos 400.000 en Alta.
  - Media: un término medio, con unos 325.000 triángulos.

### Controles
- **Gatillo más corto**: el recorrido termina antes del borde derecho (o del izquierdo en modo zurdo), así llegas al 100 % sin que el dedo choque con la funda. Si deslizas más allá del final también cuenta como 100 %.

## [5.2.2] - 2026-12-14
### Correcciones
- **Patrocinadores**: los nombres de marca inventados para las pegatinas de los coches 3D pisaban la lista de patrocinadores del juego. Por eso las ofertas salían como "undefined" con prima 0 €, y la pantalla del campeonato se quedaba en blanco tras firmar una.
- **Partidas afectadas**: se reparan solas. Si estás en la primera carrera, vuelven a salir las ofertas correctas para elegir; si ya ibas más avanzado, el campeonato sigue sin patrocinador.

## [5.2.1] - 2026-12-14
### Cámaras 3D
- **Menos desenfoque**: la zona nítida es más del doble de ancha y el desenfoque de los bordes es mucho más suave. Solo se nota un poco en lo más lejano. Se puede quitar del todo en Ajustes.
- **Cámaras más alejadas**: Seguimiento se aleja un 30 % y TV a pie de pista un 18 %, las dos algo más altas, para ver más pista alrededor del coche.

## [5.2.0] - 2026-12-14
### Entorno 3D
- **Raíles de acero gris**, dos por carril, a cada lado de la ranura.
- **Asfalto con más detalle**: árido fino con relieve, manchas de aceite, juntas con lengüetas entre tramos, tornillos de unión, costura central y goma oscura en la trazada de cada carril.
- **Césped realista**: miles de briznas en varias capas con relieve, tréboles y florecillas, zonas más secas y más frescas para que no se note la repetición, y matas de hierba alta en 3D.
- **Pianos** con estrías en relieve, pintura saltada, goma en el lado de pista, polvo fuera y canto lateral.
- **Escapatorias de grava** con piedrecitas en relieve y borde irregular hacia el césped.
- **Árboles variados**: frondosos con ramas, de otoño, cipreses y pinos piñoneros. Copas con volumen, sombra interior y hojas en relieve, y corteza en los troncos.
- **Más decorado**: barreras de neumáticos apiladas en el exterior de las curvas, vallas publicitarias (marcas inventadas), guardarraíl doble, arbustos en grupos (algunos en flor), flores silvestres, piedras, farolas con base y moldura de madera barnizada en el tablero.
- **Público** con piernas, brazos y ropa variada.
- En móviles lentos, la calidad adaptable también quita las matas de hierba.

### Correcciones
- El sonido del motor podía fallar si le llegaba un valor no numérico.

## [5.1.0] - 2026-12-14
### Coches 3D
- **Coches 3D rehechos**, con proporciones reales: antes eran la mitad de altos y por eso se veían falsos.
  - Carrocería y habitáculo de una pieza: capó, parabrisas, techo y luneta. Las aletas se ensanchan sobre las ruedas y los pasos de rueda van recortados.
  - Cristales tintados por los que se ven el piloto con casco, el baquet y la jaula antivuelco.
  - Decoración pintada sobre la chapa: dorsales en puertas y techo, patrocinadores inventados, franja parasol, juntas de puertas, capó y maletero, cierres del capó, rejillas, tapón de gasolina, ganchos de remolque y polvo en los bajos.
  - Faros LED o redondos (según el coche), pilotos traseros con barra LED y luz de lluvia.
  - Alerón con perfil de ala, derivas y soportes de cuello de cisne. Splitter, canards, taloneras y difusor con aletas, en carbono. Escapes, retrovisores, antena, limpiaparabrisas y toma de techo.
  - Ruedas con flanco redondeado y llantas de radios con disco y pinza de freno. Ahora giran con la velocidad.
  - Rally: faros auxiliares y faldillas. Raid: baca con rueda de repuesto. Descapotables con habitáculo abierto.
  - Monoplazas con pontones, suspensión a la vista, alerones de doble plano y halo.
  - Sombra de contacto bajo cada coche, para que se asiente sobre la pista.

## [5.0.0] - 2026-12-14
### Gráficos 3D
- **Carreras en 3D** con Three.js, con aspecto de maqueta en miniatura (diorama):
  - Vista isométrica alta con desenfoque tilt-shift: solo se ve nítida la zona de tu coche.
  - Luz dorada de media tarde desde la izquierda, con sombras largas y suaves. Al atardecer y de noche cambian la luz y el cielo, y se encienden las farolas.
  - Asfalto granulado oscuro, raíles metálicos brillantes en cada carril y pianos rojos y blancos desgastados.
  - Coches 3D tipo GT3 con carrocería brillante, alerón, faros encendidos e inclinación al derrapar.
  - Césped de fieltro verde oliva, vallas metálicas bajas, farolas, arbustos, árboles (alguno de otoño) y público.
  - La cámara de carrera mira en el sentido de la recta de salida.
  - Calidad adaptable: si el móvil va justo, baja sola la resolución y las sombras.
- El marcador, el minimapa, el gatillo y las fotos funcionan igual que en 2D.
- **Ajustes → Gráficos 3D**: lo desactiva y vuelve a la vista 2D si tu móvil va lento.

### Carreras
- **Se quitan los cambios de carril**: cada coche se queda en su carril toda la carrera.

## [4.7.0] - 2026-12-14
### Gráficos
- **Maqueta más realista**:
  - Césped con textura de briznas.
  - Arcén de tierra a lo largo de toda la pista, más ancho por fuera de las curvas.
  - Guardarraíl metálico continuo con postes y sombra.
  - Árboles frondosos con luz y sombra, algunos de otoño.
  - Público de pie junto a las rectas.
  - Luz de mañana algo más cálida.
- **Raíles de cobre** junto a cada ranura. La línea de color de cada carril sigue al carril, también en los cruces.
- **Puentes nuevos**: rampas largas y suaves, menos altos, con pilares de hormigón, canto del tablero y pretil.
### Nuevo
- **Carriles un 15 % más anchos**: más espacio entre coches.
- **Cruces de carril**: en la mayoría de circuitos de 4 carriles hay dos cruces por vuelta. El carril 1 pasa al 4 y el 2 al 3, así que todos recorren lo mismo; antes la diferencia entre carriles llegaba al 13 % y ahora queda en torno al 2 %. Si dos coches llegan a la vez al cruce, se tocan, y a veces el de detrás se sale.
- **La IA derrapa y se sale**: los rivales apuran en las curvas. Cuanto más rápido es el coche y más nivel tiene el piloto, más entran cruzados. Casi siempre corrigen, pero a veces insisten y se salen.
- **Speed trap de todos**: la lista de carrera muestra la última punta de cada piloto y destaca la más alta.
- **Motores por clase**: cada coche admite su motor de serie y cuatro motores reales: uno suave, uno equilibrado y dos de tope (uno de punta y otro de par). Los rallies estrenan motor de serie para que su mejora sea como la del resto.
### Cambios
- **Fuera el Scalextric digital de 2 carriles** por ahora: se ocultan sus circuitos y campeonatos.
- **Circuitos del mundo a 4 carriles**: ahora se corren con 4 coches. Sus curvas no bajan de R1 para que quepan los 4 carriles.
- **Tiempos por vuelta recalculados** para los carriles más anchos y los cruces, de nuevo entre 14,5 y 20 s.
### Correcciones
- Entrar al taller y a la puesta a punto desde un campeonato y volver atrás podía dejar la app en bucle.

## [4.6.0] - 2026-12-14
### Nuevo
- **Tema claro** en todo el juego: menús nativos, paneles de carrera (tiempos, sectores, gatillo), ventanas y la sala alrededor del circuito.
- **Speed trap** al final de la recta más larga de cada carril: al pasar aparece tu velocidad punta, con aviso si es récord del circuito. Los resultados muestran la punta de cada piloto.
- **Récords por carril**: en Entrenar, cada carril guarda su mejor vuelta, la velocidad media y la punta.
- **Categorías de potencia** (Cat. 1, 2 y 3 dentro de cada clase, por CV/t). Los rivales de un campeonato llevan coches de tu misma categoría, así las carreras son más igualadas. El concesionario muestra la categoría y filtra por ella.
- **Sin coche válido para un campeonato**:
  - «Comprar desde …» abre el concesionario en la clase adecuada.
  - «Alquilar …» te deja un coche de serie solo para ese campeonato. Se devuelve al acabar o al abandonar, y no se puede mejorar ni vender.
### Gráficos
- Los coches tienen más volumen: laterales en degradado (más oscuros abajo), ruedas que asoman, techo con bordes sombreados y luz, y algo más de altura.
- La cámara de seguimiento se acerca más.
### Correcciones
- Los reglajes vuelven a verse en las barras: la altura del imán cambia el agarre, el piñón cambia punta y aceleración y el compuesto cambia el agarre. Desde la 4.5 el agarre se quedaba clavado en el mínimo. En pista siempre funcionaron.
- El botón «⚙ Reglajes» de Entrenar ahora tiene aspecto de botón.

## [4.5.1] - 2026-12-14
### Correcciones
- La app se cerraba nada más abrirse (desde la 4.4.0). El logo del menú principal usaba el icono adaptativo de Android, que la interfaz nativa no puede dibujar. Ahora usa una imagen normal del logo.

## [4.5.0] - 2026-12-14
### Nuevo
- **Mañana, tarde y noche**: la mañana tiene luz blanca y limpia; la tarde, un atardecer dorado con sol bajo, sombras largas y tonos malva; la noche se mantiene como estaba. Se elige en carrera rápida, entrenamiento y creador de campeonatos, y los campeonatos la sortean en cada carrera.
- **Motores reales de slot 1:32**: 22 motores de Slot.it, NSR, Ninco, Scaleauto, Thunderslot y Policar con sus rpm y su par reales. Cada clase trae su motor de serie. Más rpm dan punta y más par dan empuje y freno motor. Cada motor ocupa potencial según su potencia, y los que compras se guardan para cambiarlos gratis.
- **Los caballos evolucionan**: el taller y el garaje muestran los CV y los kilos actuales frente a los de serie, además de la aceleración y el agarre ganados.
- **Cada mejora dice lo que gana**: por ejemplo «+12 CV · +10 km/h punta · +5 % aceleración» o «−16 kg». Se ve lo que aporta el nivel actual y lo que dará el siguiente, y el aviso de compra repite la ganancia.
- **Golpes y daños**: salirse de pista, chocar en el embudo o al cambiar de carril y los toques por detrás dañan el coche. Con daños baja la punta, la aceleración y el agarre. En carreras largas (10 vueltas o más, resistencia o repostaje) se repara en boxes, y la IA también entra a reparar. Parte del daño se queda en el coche y se arregla en el taller («Chasis y carrocería»).
- **Desgaste por derrape**: el neumático se gasta durante la carrera, y mucho más cuanto más cruzas el coche. Con el neumático gastado hay menos agarre en la misma carrera.
- En pista se ven el estado del neumático y los daños junto al medidor de carga en curva.
### Equilibrio
- **Vueltas de 14 a 20 segundos en toda la carrera deportiva**:
  - Cada clase tiene su ritmo: los clásicos y los karts van más despacio para aprender, y los GT, prototipos y fórmulas, más rápido.
  - Los circuitos se amplían o se reducen para que la vuelta dure unos 14,5 s con clásicos, unos 15,5 s con turismos, unos 16,5 s con rally, unos 17,5 s con GT, unos 18,5 s con prototipos y unos 19 s con fórmulas.
  - Los coches lentos corren en trazados pequeños; los rápidos, en versiones grandes de los mismos trazados.
- La carrera rápida y los campeonatos a medida ajustan el tamaño del circuito a la clase del coche de la misma forma.
- Los récords y fantasmas anteriores se borran una vez, porque con la nueva física ya no son comparables. La app lo avisa al abrirla.
### Correcciones
- El podio animado ponía al segundo en el centro y con el número equivocado.

## [4.4.0] - 2026-12-14
### Nuevo
- **Todos los menús son nativos** (Jetpack Compose): menú principal, entrenamiento (circuito, carril, sin imán, lluvia, noche y fantasmas para compartir o importar), carrera rápida, puesta a punto, ajustes, equipo, logros, fotos, reto del día, patrocinio, clasificación con elección de carril, final del campeonato con podio y creador de campeonatos. En el WebView quedan solo la pista, el editor de circuitos, la pintura del coche y el mercado de ocasión.
- **Repetición del final configurable**: siempre, solo en finales ajustados (por defecto: menos de medio segundo con otro coche o un final apretado por la victoria) o nunca. Se puede saltar en cualquier caso.
- **Campeonatos con más miga**:
  - Formatos de carrera: sprint (más corta, mitad de puntos), parrilla invertida (sin clasificación, el líder sale último) y doble puntuación en la última carrera.
  - Eventos entre carreras con dos opciones: motor recién rodado, rueda de prensa contra un rival, neumáticos de lluvia, apuesta local, trencillas que chispean y alquiler de pista libre.
  - Rival directo: el piloto más cercano en la general. Ganarle da un 15 % extra del premio.
  - Los rivales mejoran sus coches a lo largo del campeonato.
  - Noticias del paddock y calendario con el formato de cada carrera.
### Gráficos
- Efecto maqueta (desenfoque arriba y abajo, se puede quitar en Ajustes) y gradación de color más cálida.
- Sombra de contacto bajo los coches y brillo de la carrocería que sigue al giro.
- Goma acumulada en la trazada, sombreado en el borde del césped y brillo plástico en la pista.
- Con lluvia la pista se ve mojada, con charcos y reflejos.
- La cámara de seguimiento se acerca más: los coches se ven más grandes.
### Sonido
- Motor de combustión en lugar del zumbido eléctrico: explosiones según las revoluciones, cambio de marchas simulado y solo un toque del motor eléctrico de fondo. Los rivales también suenan a gasolina.
### Correcciones
- La clasificación por equipos sumaba los puntos del piloto equivocado.

## [4.3.0] - 2026-12-14
### Nuevo
- **Campeonato en curso nativo**: circuito con su silueta, meteo y luz, vueltas y récord, avisos (sin imán, repostaje), comentario de un rival, patrocinador y su objetivo, tu coche con prestaciones y desgaste, clasificación (clasificar o saltar) y botón «¡A la parrilla!», clasificación general con duelos y compañero de equipo, resultados anteriores y abandonar con confirmación.
- **Resultados de carrera nativos**: tu posición destacada con animación, premio, compañero, sueldos y patrocinador, y la tabla de la carrera con tiempo total, diferencia, vuelta rápida, sectores en color (morado, verde, amarillo), salidas, paradas, sanciones y puntos. Desde aquí se continúa al siguiente circuito o a la clasificación final.
### Cambios
- Al volver atrás desde una pantalla nativa de campeonato o resultados se vuelve al menú, nunca a la pista congelada.

## [4.2.0] - 2026-12-14
### Nuevo
- **Taller nativo**: potencial usado, prestaciones, velocidad punta, mantenimiento de neumáticos y trencillas, y las seis mejoras con su nivel y precio. Acceso directo a la puesta a punto.
- **Campeonatos nativos**: campeonato en curso con botón para continuar, secciones plegables con tu progreso (podios conseguidos), premios a la vista, dificultad, requisitos y candados, y tus campeonatos a medida (correr y borrar).
### Diseño
- Nueva identidad visual sacada del logo: fondo azul noche de boxes, rojo de carreras y oro para el dinero, en el juego y en las pantallas nativas.
- Tipografías nuevas: Saira Condensed para títulos, cifras y botones, y Barlow para los textos (licencia OFL, incluidas en la app).
- Los títulos de pantalla van sobre una placa de dorsal roja con raya dorada; los botones principales («¡A correr!», «Carrera rápida») comparten su inclinación.
- Tarjetas con brillo de cromo, encabezados de sección con marca roja, chips y pestañas en azul y los carteles del circuito con la nueva tipografía.

## [4.1.0] - 2026-12-14
### Nuevo
- El juego pasa a llamarse **Slot Racing**, con logo nuevo (icono de la app, pantalla de arranque y menú principal).
- **Concesionario nativo** (Jetpack Compose): pestañas por clase, «Todos» y «★ Favoritos», buscador, orden por precio, potencia, CV/t, potencial o año, filtro «Me lo puedo permitir» y compra con confirmación. La pestaña «♻️ Ocasión» abre el mercado de segunda mano del juego.
- **Garaje nativo**: tus coches con prestaciones reales (con mejoras y desgaste), estado de neumáticos y trencillas, valor de venta, y botones Usar, Taller, Pintar y Vender.
- Los dibujos de los coches de las pantallas nativas los genera el motor del juego, con tu decoración personalizada.
- Historial de cambios en GitHub y publicación automática de cada versión como «Slot Racing X.Y.Z.apk».
### Cambios
- Las compilaciones muestran los errores de Kotlin directamente en GitHub para corregirlos más rápido.

## [4.0.0] - 2026-12-14
### Nuevo
- **App nativa** en Kotlin + Jetpack Compose (Android 16, compatible desde Android 7), compilada en GitHub Actions con APK y AAB para Google Play.
- Pantalla de arranque e icono adaptativo; pantalla completa respetando la cámara frontal.
- Copia espejo de la partida en la app e inclusión en la copia automática de Google.
- **Copia de seguridad nativa**: guardar en archivo, enviar y recuperar la partida.
- Fotos de la galería del juego al móvil («📲 Al móvil»), vibración nativa y botón atrás gestionado por Android.

## [3.4] - 2026-12-13
### Mejoras visuales
- Coches con juntas de paneles, pegatinas, brillo de barniz, suspensiones en monoplazas, sombra difuminada y luces de freno.
- Piezas de pista con grosor y enganches, bordillos con relieve y raíles metálicos.
- Grada con público y techo, boxes en 3D con garajes de colores, vallas, farolas, puestos de comisarios, tablero con vetas de madera y suelo de garaje.

## [3.3] - 2026-12-13
### Nuevo
- **Carrera rápida**: coche, circuito, vueltas, nivel de rivales, lluvia, noche e imán, sin dinero en juego.
- Concesionario con buscador, orden, filtros y favoritos; selector de circuitos con buscador y favoritos.
- Edificio de boxes, pórtico de salida con semáforo, vallas publicitarias, más vegetación y luz ambiental.
### Cambios
- Economía reequilibrada (clásicos, campeonatos digitales, karting, Fórmula real y tope de premios por temporada).

## [3.2] - 2026-12-13
### Nuevo
- 100 coches más (195 en total) en todas las clases.
- 50 circuitos reales en formato Digital de 2 carriles y 8 coches (40 con trazado de datos reales de F1).
- 10 campeonatos nuevos en «🌍 Circuitos del mundo».

## [3.1] - 2026-12-13
### Nuevo
- Reto del día, fantasmas compartibles por código, bandera amarilla y coche de seguridad, resistencia por tiempo, cambios de carril en curva.
- Segundo piloto y campeonato de equipos, mecánico e ingeniero con sueldo, mercado de ocasión y temporadas.
- Vibración en el derrape, calibración del gatillo, modo zurdo y ayudas por niveles (aviso, línea ideal, frenada automática).
- Noche, lluvia, podio animado, fotos y galería; 20 logros con premio.
- Karts, camiones, clásicos de los 50 y clase Rally Raid con barro.

## [3.0] - 2026-12-12
### Nuevo
- Modo **Digital**: 8 coches en 2 carriles con cambios de carril y botón para cambiar.
- Circuitos más originales.

## [1.0 – 2.x] - 2026-12
- Tycoon de carrera con 75 coches reales, mejoras, campeonatos y copas monomarca, gatillo deslizante y derrapes.
- Tiempos totales, diferencias en directo y sectores; tutorial, entrenamientos con fantasma, sonido, clasificación, reglajes, desgaste, patrocinadores, repeticiones, cámaras y personalización.
- Imán / sin imán, combustible y paradas, creador de campeonatos y de circuitos, piezas especiales (puentes, peraltes, nieve, saltos, embudos) y copas de velocidad, rally y técnicas.
