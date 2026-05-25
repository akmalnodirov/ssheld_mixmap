<script setup>
const value = ref('');
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 p-8">
    <UCard class="w-full max-w-md">
      <template #header>
        <div class="flex items-center gap-2">
          <UIcon name="i-lucide-check-circle" class="text-xl text-primary" />
          <h2 class="text-lg font-semibold">Nuxt UI render test</h2>
        </div>
      </template>

      <div class="space-y-4">
        <p class="text-sm text-muted">
          If this looks styled — a bordered card, a real input, colored buttons —
          then Nuxt UI is rendering and we can rebuild the speed-camera page.
        </p>

        <UInput v-model="value" placeholder="Type something…" icon="i-lucide-search" />

        <div class="flex gap-2">
          <UButton color="primary">Primary</UButton>
          <UButton color="neutral" variant="outline">Outline</UButton>
          <UButton color="error" variant="soft">Soft</UButton>
        </div>

        <UAlert
            color="success"
            variant="soft"
            title="Working"
            description="Nuxt UI components are styled correctly."
            icon="i-lucide-party-popper"
        />
      </div>

      <template #footer>
        <div class="flex items-center justify-between">
          <UBadge color="primary" variant="subtle">v4</UBadge>
          <UButton trailing-icon="i-lucide-arrow-right" size="sm">Looks good</UButton>
        </div>
      </template>
    </UCard>
  </div>
</template>
