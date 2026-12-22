<script setup lang="ts">
import PageHeader from '@/modules/shared/components/PageHeader.vue'

const items: { q: string; verdict: string; tone: 'yes' | 'part' | 'no'; text: string; links: [string, string][] }[] = [
  { q: '¿Jugar ajedrez, Nim o póker te hace más inteligente?', verdict: 'Casi no', tone: 'no', text: 'Mejoras mucho en el juego y en tareas muy parecidas. Cuando se compara con otro grupo que también hace algo activo, el efecto sobre la inteligencia general es pequeño o nulo. Los ajedrecistas puntúan más alto en pruebas cognitivas, pero eso puede ser porque quien ya tenía facilidad se queda jugando.', links: [['Sala y Gobet, 2017', 'https://journals.sagepub.com/doi/10.1177/0963721417712760'], ['Sala et al., 2019 (metaanálisis de metaanálisis)', 'https://doi.org/10.1525/collabra.203']] },
  { q: '¿Puedes aprender a decidir mejor con un juego?', verdict: 'Sí, con retroalimentación', tone: 'yes', text: 'Una sola sesión de un juego contra sesgos los redujo durante al menos dos meses. En otro estudio con 290 estudiantes de posgrado, los entrenados eligieron 29 % menos la solución sesgada en un caso que no sabían que se evaluaba. De aquí sale «Regla oculta».', links: [['Morewedge et al., 2015', 'https://openaccess.city.ac.uk/id/eprint/12324'], ['Sellier et al., 2019', 'https://open.bu.edu/items/704bd6b8-5dbc-4a82-961b-48b6f63cd76e']] },
  { q: '¿Se puede entrenar la confianza?', verdict: 'Sí', tone: 'yes', text: 'Menos de una hora de entrenamiento en probabilidad mejoró la precisión de pronósticos reales entre 6 y 11 %. No se sabe qué parte del entrenamiento hizo el trabajo. De aquí sale «Calibración».', links: [['Chang et al., 2016', 'https://ideas.repec.org/a/cup/judgdm/v11y2016i5p509-526_8.html']] },
  { q: '¿Se puede entrenar la rapidez?', verdict: 'En parte', tone: 'part', text: 'En el estudio ACTIVE, mayores de 65 años entrenaron velocidad visual adaptativa. A 20 años, 40 % de quienes además hicieron sesiones de refuerzo tenía diagnóstico de demencia, frente a 49 % del grupo de control. Sin refuerzos no hubo beneficio claro. No sabemos si vale para personas más jóvenes. De aquí se inspira «Campo visual».', links: [['ACTIVE a 20 años, 2026', 'https://www.eurekalert.org/news-releases/1115744']] },
  { q: '¿Los juegos de mesa protegen la mente al envejecer?', verdict: 'Asociación, no prueba', tone: 'part', text: 'En una cohorte francesa seguida 20 años, los jugadores tuvieron 15 % menos riesgo de demencia. Puede que el juego ayude, o que quien está mejor juegue más.', links: [['Dartigues et al., 2013', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3758967']] },
  { q: '¿Qué ayuda contra la niebla mental?', verdict: 'Buscar la causa', tone: 'yes', text: 'La niebla es un síntoma, no una enfermedad: sueño, apnea, tiroides, B12, hierro, ánimo y medicamentos son causas frecuentes. El ejercicio, incluso ligero, mejora la cognición general con un efecto entre pequeño y moderado. No encontramos ensayos que muestren que estos juegos la quiten.', links: [['Singh et al., 2025 (2.724 ensayos)', 'https://pubmed.ncbi.nlm.nih.gov/40049759/'], ['Causas frecuentes, UPMC', 'https://share.upmc.com/2025/11/brain-fog-causes/']] },
  { q: '¿Sirve medir tu tiempo de reacción?', verdict: 'Sí, contra ti mismo', tone: 'part', text: 'La prueba de vigilancia de 3 minutos detectó la falta de sueño igual que la de 10 en su validación original. Estudios posteriores discuten si son intercambiables. Por eso el chequeo solo te compara contigo.', links: [['Basner et al., 2011', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3197786']] },
  { q: '¿Por qué no hay dual n-back?', verdict: 'Poco respaldo', tone: 'no', text: 'Mejora la propia tarea. Frente a grupos de control activos, el efecto sobre la inteligencia fluida queda cerca de cero, y sigue en disputa.', links: [['Soveri et al., 2017', 'https://gwern.net/doc/dual-n-back/2017-soveri.pdf']] },
]
const tones = { yes: 'bg-teal-soft text-teal', part: 'bg-gold-soft text-gold', no: 'bg-red-soft text-red' }
</script>

<template>
  <div class="flex max-w-3xl flex-col gap-6">
    <PageHeader eyebrow="gimnasio · evidencia" title="Qué dice la ciencia" lede="Qué puedes esperar de estos juegos y qué no, según las investigaciones.">
      <RouterLink to="/juegos" class="font-mono text-[12px] text-muted hover:text-teal">← sala de juegos</RouterLink>
    </PageHeader>
    <section class="panel-hl flex flex-col gap-2 p-5">
      <h2 class="text-xl font-bold">Cómo sacarles provecho</h2>
      <ol class="list-decimal space-y-1 pl-5">
        <li>Duerme y muévete primero: dormir poco baja tu alerta, y el ejercicio mejora la cognición.</li>
        <li>Haz sesiones cortas y repártelas en la semana, en vez de una larga.</li>
        <li>Lee siempre el porqué de un fallo: la retroalimentación es la parte que enseña.</li>
        <li>Al terminar, busca una decisión tuya con la misma estructura. La transferencia no llega sola.</li>
      </ol>
    </section>
    <article v-for="i in items" :key="i.q" class="card flex flex-col gap-2 !p-5">
      <span class="pill self-start" :class="tones[i.tone]">{{ i.verdict }}</span>
      <h2 class="text-xl font-bold">{{ i.q }}</h2>
      <p>{{ i.text }}</p>
      <p class="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[12px]"><a v-for="[t, u] in i.links" :key="u" :href="u" target="_blank" rel="noopener" class="text-teal hover:underline">{{ t }} ↗</a></p>
    </article>
  </div>
</template>
