<script setup lang="ts">
const user = useSupabaseUser();
const redirectInfo = useSupabaseCookieRedirect();

watch(
  user,
  () => {
    if (user.value) {
      // Read and clear the saved redirect path
      const redirectPath = redirectInfo.pluck();
      return navigateTo(redirectPath || "/");
    }
  },
  { immediate: true }
);
</script>

<template>
  <div class="tw:container">Waiting for login...</div>
</template>
