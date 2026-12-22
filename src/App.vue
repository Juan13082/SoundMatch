<script setup>
import { onBeforeUnmount, onMounted } from 'vue'
import { useSoundMatch } from '@/composables/useSoundMatch'
import AppHeader from '@/components/AppHeader.vue'
import NoticeBar from '@/components/NoticeBar.vue'
import MatchHero from '@/components/MatchHero.vue'
import SectionBlock from '@/components/SectionBlock.vue'
import SlotPair from '@/components/SlotPair.vue'
import NowPlayingCard from '@/components/NowPlayingCard.vue'
import GenreChart from '@/components/GenreChart.vue'
import TopList from '@/components/TopList.vue'
import MinutesCompare from '@/components/MinutesCompare.vue'
import TopSongCard from '@/components/TopSongCard.vue'
import RangePicker from '@/components/RangePicker.vue'
import Top50View from '@/components/Top50View.vue'
import CompareExtras from '@/components/CompareExtras.vue'
import ViewTabs from '@/components/ViewTabs.vue'

const { state, rangeInfo, init, dispose } = useSoundMatch()

onMounted(init)
onBeforeUnmount(dispose)
</script>

<template>
  <AppHeader />

  <main class="wrap">
    <ViewTabs />
    <NoticeBar />

    <Top50View v-if="state.view === 'top50'" />

    <template v-else>
    <MatchHero />
    <RangePicker />

    <SectionBlock id="now" title="Läuft gerade" hint="Aktualisiert sich alle 10 Sekunden.">
      <SlotPair v-slot="{ side, user }">
        <NowPlayingCard :side="side" :user="user" />
      </SlotPair>
    </SectionBlock>

    <SectionBlock id="genres" title="Genres" :hint="`Anteil an den Top-Künstlern ${rangeInfo.text}.`">
      <GenreChart />
    </SectionBlock>

    <SectionBlock
      id="artists"
      title="Top-Künstler"
      :hint="`${rangeInfo.label}. „Beide“ heisst: auch in der Top 20 des anderen.`"
    >
      <SlotPair v-slot="{ side, user }">
        <TopList :side="side" :user="user" kind="artists" />
      </SlotPair>
    </SectionBlock>

    <SectionBlock id="tracks" title="Top-Tracks" :hint="rangeInfo.label + '.'">
      <SlotPair v-slot="{ side, user }">
        <TopList :side="side" :user="user" kind="tracks" />
      </SlotPair>
    </SectionBlock>

    <SectionBlock
      id="minutes"
      title="Gehörte Minuten"
      hint="Geschätzt aus den letzten 50 abgespielten Songs der letzten 7 Tage."
    >
      <MinutesCompare />
    </SectionBlock>

    <SectionBlock id="top" title="Song der Woche" hint="Am häufigsten gehört in den letzten 7 Tagen.">
      <SlotPair v-slot="{ side, user }">
        <TopSongCard :side="side" :user="user" />
      </SlotPair>
    </SectionBlock>

    <CompareExtras />

    <footer class="foot">
      <p>
        Daten kommen direkt von der Spotify Web API. Spotify bietet Top-Listen nur für 4 Wochen, 6 Monate und 12 Monate;
        die 7 Tage sind eine Näherung. Es werden keine Daten auf einem Server gespeichert; die Anmeldung bleibt nur in
        deinem Browser.
      </p>
    </footer>
    </template>
  </main>
</template>

<style scoped>
.foot {
  margin-top: 56px;
  padding-block: 24px 40px;
  border-top: 1px solid var(--line);
  color: var(--faint);
  font-size: 12.5px;
  max-width: 70ch;
}
.foot p {
  margin: 0;
}
</style>
