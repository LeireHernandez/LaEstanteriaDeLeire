// Revista nº 6 · ¡Hola!
(function(){
var C='#c2550f';
function pag(k,h,sub,body){return '<div class="leaf"><div class="pg"><p class="k">'+k+'</p><h2>'+h+'</h2>'+(sub?'<p class="sub">'+sub+'</p>':'')+body+'<div class="num">0</div></div></div>';}
function box(t,x){return '<div class="box"><b>'+t+'</b>'+x+'</div>';}
window.REVISTAS=window.REVISTAS||[];
window.REVISTAS.push({num:6,date:"2027-01-01",title:"¡Hola!",color:C,html:
'<div class="leaf"><div class="pg cover" style="background:'+C+'"><div class="top"><span>NÚMERO 6 · ENERO 2027</span><span>AÑO NUEVO</span></div><h1>¡Hola!</h1><em>Estantería nueva, abrazo obligatorio y un jefe que no bebe agua.</em><div class="lab">EN ESTE NÚMERO</div><ul><li>La cena de empresa, plato a plato</li><li>Alberto, casi un infarto</li><li>Parte médico y propósitos</li><li>El culebrón de Aitor</li><li>Tu turno: viaje y serpiente</li></ul></div></div>'

+pag('Sumario','En este número','Cinco secciones y un abrazo pendiente',
'<div class="sum"><b>Bienvenida</b><span>Feliz año, tu regalo, las novedades y tu veredicto</span></div><div class="sum"><b>Trabajo</b><span>Beasain, la cena de empresa, los de Zaragoza y Alberto</span></div><div class="sum"><b>Vida propia</b><span>Salud, francés y juegos de mesa</span></div><div class="sum"><b>Familia</b><span>Aitor, segunda temporada, y el dato verificado</span></div><div class="sum"><b>Tu turno</b><span>El viaje y la serpiente glotona</span></div>')

+pag('Bienvenida · Carta de la directora','¡Feliz año, Hugo!','Tu regalo de Navidad está en tus manos',
'<p>Estrenamos 2027 y la ocasión merecía algo especial: mi regalo de Navidad para ti es <b>esta nueva versión de la estantería</b>. Con ella llega también una norma de la casa: a partir de ahora las revistas te las voy a dar en persona, que si no, no me haces caso.</p><p>Así que, si estás leyendo esto, es que ya estoy contigo. <b>Deja la revista un segundo y agradéceme el esfuerzo con un abrazo.</b></p><div class="hug"><span>Espacio reservado para el abrazo</span></div><p class="small">No pases de página sin haber cumplido. La redacción te está mirando.</p>')

+pag('Bienvenida · Novedades','Ahora que ya me has abrazado…','Toca presentar las funciones nuevas',
'<p>Good boy. Me gusta que hagas lo que te ordeno.</p><p>Cumplido el trámite, llega el momento de enseñarte todo lo que ha cambiado. Y como hay cosas que se explican mejor en vivo y en directo, esta redacción conecta ahora mismo con su enviada especial.</p>'+box('Conexión en directo','Le doy la palabra a <strong>la Leire física</strong>, que está a tu lado. Adelante, Leire.')+'')

+pag('Bienvenida · Tu veredicto','¿Está mejor o no?','Ya la has visto: ahora te toca puntuar',
'<p>Esta redacción encaja las críticas con mucha deportividad. Sobre todo las buenas.</p><div data-puzzle="nota"></div>')

+pag('Trabajo · La actualidad','Rumbo a Beasain','Botas nuevas, chaleco en camino y una cesta tristona',
'<p>Empezamos por el parte laboral. Estoy <b>de fiesta hasta el 4 de enero</b> y el <b>día 5 pongo rumbo a Beasain</b>, después de casi dos meses de negociaciones con CAF. Ha costado, pero allá vamos.</p><p>La expedición ya tiene uniforme: soy la orgullosa propietaria de unas botas de seguridad y la empresa me va a regalar además un chaleco. Y menos mal, porque la cesta de Navidad fue un poco triste…</p>')

+pag('Trabajo · La cena de empresa','Mi jefe me recibió bailando flamenco','18 de diciembre: crónica de una llegada',
'<p>El 18 salí de trabajar y me fui al restaurante con dos compañeros. No había hecho más que entrar cuando mi jefe me vio y decidió saludarme con una especie de intento de flamenco. Admito que me dio un poco de vergüenza. Sobra decir que, para entonces, él ya iba bastante borracho.</p><p>La velada prometía, aunque el escenario no tanto. Otros años la cita ha sido en <b>Astelena</b>, el restaurante del cocinero Ander González, con menú degustación. Este año tocó un restaurante al lado de la oficina. Un <i>downgrade</i> en toda regla. Pasa la página y juzga la carta.</p>')

+pag('Trabajo · La carta','El menú, plato a plato','Con las notas de nuestra crítica gastronómica',
'<div class="carta"><div class="tit">Cena de Navidad<small>18 · XII · 2026</small></div><h4>Entrantes</h4><p><strong>Especie de talo de hongos y bechamel</strong><em>«Especie de» es la definición técnica.</em></p><h4></h4><p><strong>Ensalada con ricota (o algo así)</strong><em>Con tomate seco confitado y varias cosas raras más.</em></p><h4></h4><p><strong>Gyozas</strong><em>De verdura y de carne.</em></p><h4>Principal</h4><p><strong>Cachopo</strong><em>Con patatas fritas y pimientos.</em></p><h4>Postre a elegir</h4><p><strong>Tarta de queso</strong><em>Mi elección. Bastante mediocre.</em></p><h4>Sobremesa</h4><p><strong>Cafecito y cubatas</strong><em>Gratis. Aquí remontamos.</em></p></div>'+box('Veredicto de la crítica','De degustación, poco. Cubatas gratis. Se compensa.')+'')

+pag('Trabajo · Crónica','«¡VAMOS, LEIRE!»','El concurso de presentaciones de los novatos',
'<p>Al parecer es tradición de la casa: los novatos tienen que presentarse delante de todos, unas 100 personas, y pasar su correspondiente vergüenza. Gana quien más pelota le haga a la empresa.</p><p>Yo juego con ventaja, o con desventaja, según se mire: tengo al jefe más gracioso de la empresa y todo el mundo le quiere. En cuanto salí, se puso a gritar <b>«¡VAMOS, LEIRE!»</b> como un puto loco (iba bien de pedo) y la sala entera se echó a reír.</p><h3>La táctica Alberto</h3><p>Cuando pude recuperar la atención del público, empecé. Dije que trabajaba con <b>Alberto</b> y la gente aplaudió y vitoreó de broma para vacilarle. Como no sabía muy bien cómo llevar la presentación, encontré la solución: nombrarle cada vez que podía.</p><p>Cada «Alberto» eran unos 30 segundos de aplausos y gritos, y acabamos todos riendo. No gané, porque no hice la pelota, pero mi presentación fue muy divertida.</p>'+box('Marcador final','Pelotas a la empresa: 0. Menciones a Alberto: incontables.')+'')

+pag('Trabajo · Sobremesa','Los de Zaragoza','Cómo perder una silla y ganar la noche',
'<p>Me senté con mis compañeros y le guardé sitio a mi amiga Sara, que venía un pelín tarde. Cuando me escribió que ya había llegado, bajé al aparcamiento a buscarla para decirle dónde estábamos. Al volver, le habían quitado el sitio. No la iba a dejar sola, así que nos fuimos las dos a sentarnos con unos desconocidos.</p><p>Bendito robo. Eran <b>los de Zaragoza y fueron DIVERTIDÍSIMOS</b>. Nos contaron historias chulísimas de su ciudad y de viajes de trabajo a sitios como Australia. Me pasé la comida riendo, me cayeron increíblemente bien y acabaron convenciéndonos para salir de fiesta con ellos.</p><p>Fue increíble. Los demás detalles te los cuento en persona, para que esto no se haga muy largo. La única pega: mi jefe me dijo que me iba a invitar a un cubata y no lo hizo. Le perdono, porque tenía una razón bastante razonable…</p>')

+pag('Trabajo · Drama','El casi infarto de Alberto','Angina de pecho y varios días ingresado',
'<p>Esta era la razón. A mi jefe el otro día casi le da un infarto: fue una <b>angina</b> y estuvo ingresado varios días.</p><p>¿Y sabes qué hace este hombre? <b>No bebe agua porque no le gusta el sabor</b>. Solo toma café o agua mezclada con ibuprofeno. PERO ¿¡ESTAMOS LOCOS!?</p><p>El historial no mejora: fuma como un camionero, no hace nada de deporte, gestiona el estrés de forma lamentable y, para rematar, se le olvidó tomar la pastilla del corazón.</p><p>Su familia ha pasado a la acción y le ha comprado una máquina para hacer agua con gas en casa, porque ese sabor sí le gusta. A ver si así abandona el agua con ibuprofeno.</p>'+box('Diagnóstico de la redacción','Puto loco.')+'')

+pag('Vida propia · Salud','Parte médico','De ánimo, bien. De regla, no tanto',
'<p>Falta <b>un mes para las pruebas</b> que dirán a qué se deben mis desequilibrios hormonales. En lo emocional estoy bien: en el último mes no he notado ningún cambio de ánimo.</p><p>La regla es otra historia. Ya sabes que he estado <b>34 días</b> seguidos con ella, y parece que ha vuelto otra vez. Estoy a punto de que me dé una anemia, y el médico me dice que mientras no me maree no pasa nada, que espere a las pruebas de febrero…</p>'+box('Estado general','Ánimo: bien. Útero: en huelga de descanso.')+'')

+pag('Vida propia · Propósitos','Se busca francés desaparecido','Balance de unas fiestas sin abrir un apunte',
'<p>Confesión: en diciembre no he estudiado nada de francés. Entre las fiestas, el curro, el ajedrez de arcilla que no salió, esta app, otra que me he hecho para propósitos y <i>vision boards</i> y la que ya te enseñé, el francés está aparcado del todo.</p><p>Pero volverá en breve, porque uno de mis propósitos de año nuevo es tener <b>como mínimo un A2</b>. Queda por escrito.</p><h3>Botín navideño</h3><p>Entre otras cosas, me han regalado dos juegos de mesa: <b>Código Secreto</b> y <b>Hitster Bingo musical</b>. Y yo me he comprado el <b>Pick Your Poison</b>.</p>'+box('Aviso','Ve preparándote para jugar.')+'')

+pag('Familia · Culebrón','Aitor: ¿segunda temporada?','Mi primo se plantea volver con ella',
'<p>Cuando parecía que la trama se calmaba, llega el giro: igual mi primo vuelve con la chica.</p><p>Sus padres le han dicho que no. Al parecer hay cosas internas muy fuertes que no han querido contar al resto de la familia. Reconocen que no pueden decidir por él, pero le han dado un consejo: si vuelven, que no vayan a vivir a casa de Aitor.</p>'+box('Suposiciones de la redacción · sin confirmar','Por comentarios y miradas entre mis tíos y mi primo, sospecho que hubo cuernos por parte de ella. Sus padres creen que quiere volver con Aitor porque con la otra persona no ha funcionado, y no se fían de que no esté buscando algo más, como la última vez.')+'')

+pag('Familia · La redacción verifica','¿Tendría que irse él de su casa?','Veredicto: cierto solo en parte',
'<p><b>El temor de mis tíos:</b> que vuelvan, vivan en casa de Aitor, lo dejen y sea él quien tenga que irse de su piso, porque el bebé se quedaría con ella por la lactancia.</p><p>En Euskadi manda la Ley 7/2015, que se centra en los hijos, estén o no casados los padres. La lactancia cuenta, pero no decide por sí sola con quién se queda el bebé.</p><p>La casa se asigna según el interés del menor, la necesidad de cada uno y de quién es la vivienda. Ella podría quedarse con el uso aunque el piso sea de él, normalmente por un tiempo y con posible compensación para Aitor. La propiedad no cambia, pero mis tíos siguen un tanto preocupados.</p>')

+pag('Tu turno · Agenda','Hugo, tienes hasta el 29 de enero','Destino, cuándo y cuántos días',
'<p>Se busca compañero de viaje con capacidad de decisión. Dime a dónde y toca los días que te vengan bien. En <span class="rosa">rojo</span> van los de mi calendario laboral (jornada de 7 h) y en <span class="azul">azul</span> mis festivos. <b>Me gustaría que cayera algún día rojo.</b></p><div data-puzzle="viaje"></div>')

+pag('Tu turno · Pasatiempos','La serpiente glotona','Desliza el dedo y que no quede ni una manzana',
'<div data-puzzle="snake"></div>')

+'<div class="leaf"><div class="pg cover" style="background:'+C+';text-align:center;align-items:center;justify-content:center"><h1 style="margin:0 0 14px">¡Adiós!</h1><p style="font:italic 22px/1.3 Georgia,serif">Feliz 2027. Me debes otro abrazo por haber llegado hasta el final.</p><p class="small" style="color:#fff">Editado con cariño por Leire Hernández para Hugo Morales.</p></div></div>'
});
})();
