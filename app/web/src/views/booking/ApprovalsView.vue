<script setup lang="ts">
// «Approve» in the phone bottom bar of leaders and Admin: the same list as on their home page.
import { useI18n } from 'vue-i18n'
import ApprovalsCard from '../../components/ApprovalsCard.vue'

const { t } = useI18n()
</script>

<template>
  <h1 class="page-title">{{ t('tab.approve') }}</h1>
  <ApprovalsCard />
</template>
