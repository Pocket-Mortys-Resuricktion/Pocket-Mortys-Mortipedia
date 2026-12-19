<script setup>
// Type chip with its emote (normaltype, rocktype, papertype, scissorstype)
import Emote from './Emote.vue'
import { typeEmote } from '../lib/emoteNames.js'
defineProps({ type: String })
</script>

<template>
  <span class="pm-chip" :class="`t-${type}`"><Emote :name="typeEmote(type)" />{{ type }}</span>
</template>
