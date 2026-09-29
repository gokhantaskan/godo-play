<script setup lang="ts">
import { z } from "zod";

import { useSessionState } from "~/composables/useSessionState";
import GameCrossplayInformationForm from "~~/app/components/GameDetails/GameCrossplayInformationForm.vue";
import { SUPPORTED_PLATFORMS, SUPPORTED_STORES } from "~~/shared/constants";
import { CATEGORIES } from "~~/shared/constants/categories";
import { InsertPlatformGroupSchema } from "~~/shared/schemas/platformGroup";
import { InsertStorePlatformSchema } from "~~/shared/schemas/storePlatform";
import type {
  CrossplayInformation,
  PlatformId,
} from "~~/shared/types/crossplay";
import type { StoreHardcoded } from "~~/shared/types/globals";

// Define types that were previously in submit-game.ts
type PlatformGroups = PlatformId[][];
type Store = StoreHardcoded;
type StoreData = Partial<
  Record<
    StoreHardcoded["slug"],
    {
      crossplayPlatforms: PlatformId[];
      storeUrl?: string;
    }
  >
>;

const category = defineModel<number>("category", {
  required: true,
  default: 0,
});

const freeToPlay = defineModel<boolean>("freeToPlay", {
  required: true,
  default: false,
});

const platformGroups = defineModel<PlatformGroups>("platformGroups", {
  required: true,
  default: () => [[]],
});

const stores = defineModel<Store["slug"][]>("stores", {
  required: true,
  default: () => [],
});

const storePlatforms = defineModel<StoreData>("storePlatforms", {
  required: true,
  default: () => ({}),
});

const gameModes = defineModel<number[]>("gameModes", {
  required: true,
  default: () => [],
});

const tags = defineModel<number[]>("tags", {
  required: true,
  default: () => [],
});

const { tags: sessionTags, gameModes: sessionGameModes } = useSessionState();

const crossplayInformation = defineModel<CrossplayInformation>(
  "crossplayInformation",
  {
    required: true,
    default: () => ({
      evidenceUrl: "",
      information: "",
      isOfficial: false,
    }),
  }
);

// Validation state
const errors = ref<Record<string, string>>({});

// Computed properties
const selectedPlatformGroups = computed(() => platformGroups.value);

const platformGroupIndexWithPC = computed(() => {
  const index = selectedPlatformGroups.value.findIndex((group: PlatformId[]) =>
    group.includes(6)
  );
  return index === -1 ? null : index;
});

const platformsWithPC = computed(() => {
  if (platformGroupIndexWithPC.value === null) {
    return [];
  }

  return selectedPlatformGroups.value[platformGroupIndexWithPC.value];
});

const allSelected = computed(() => {
  const selectedPlatforms = new Set(selectedPlatformGroups.value.flat());
  return SUPPORTED_PLATFORMS.every(platform =>
    selectedPlatforms.has(platform.id)
  );
});

// Methods
function getExcludedPlatforms(currentGroupIndex: number): PlatformId[] {
  return selectedPlatformGroups.value.reduce<PlatformId[]>(
    (acc: PlatformId[], group: PlatformId[], index: number) => {
      if (index !== currentGroupIndex) {
        acc.push(...group);
      }
      return acc;
    },
    []
  );
}

function addPlatformGroup(): void {
  platformGroups.value = [...platformGroups.value, []];
}

function removePlatformGroup(index: number): void {
  platformGroups.value = platformGroups.value.filter(
    (_: unknown, i: number) => i !== index
  );

  if (platformGroups.value.length === 0) {
    platformGroups.value = [[]];
  }
}

function updateStorePlatforms(
  store: Store["slug"],
  data: {
    crossplayPlatforms?: PlatformId[];
    storeUrl?: string;
  }
): void {
  try {
    // Validate the store data
    InsertStorePlatformSchema.parse({
      storeId: 0, // This will be resolved by the server from the slug
      gameId: 0, // This will be set by the server
      storeUrl: data.storeUrl,
    });

    storePlatforms.value[store] = {
      crossplayPlatforms: data.crossplayPlatforms ?? [],
      storeUrl: data.storeUrl,
    };

    // Clear any previous errors
    errors.value = {
      ...errors.value,
      [`storePlatforms.${store}`]: "",
      [`storePlatforms.${store}.url`]: "",
    };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const fieldError = error.issues[0];
      const errorPath = fieldError?.path[0];

      if (errorPath === "storeUrl") {
        errors.value = {
          ...errors.value,
          [`storePlatforms.${store}.url`]: fieldError?.message || "Invalid URL",
        };
      } else {
        errors.value = {
          ...errors.value,
          [`storePlatforms.${store}`]: fieldError?.message || "Invalid data",
        };
      }
    }
  }
}

// Watchers
watch(
  platformGroups,
  (groups: PlatformGroups) => {
    const hasPCPlatform = groups.some((group: PlatformId[]) =>
      group.includes(6 as PlatformId)
    );

    if (!hasPCPlatform) {
      stores.value = [];
      storePlatforms.value = {};
    }

    // Validate each group
    groups.forEach((group: PlatformId[], index: number) => {
      try {
        InsertPlatformGroupSchema.parse({
          gameId: 0, // This will be set by the server
        });
        errors.value = {
          ...errors.value,
          [`platformGroups.${index}`]: "",
        };
      } catch (error) {
        if (error instanceof z.ZodError) {
          errors.value = {
            ...errors.value,
            [`platformGroups.${index}`]:
              error.issues[0]?.message || "Invalid platform group",
          };
        }
      }
    });
  },
  { deep: true }
);

watch(
  stores,
  (newStores, oldStores) => {
    if (oldStores) {
      const removedStores = oldStores.filter(
        store => !newStores.includes(store)
      );

      storePlatforms.value = Object.fromEntries(
        Object.entries(storePlatforms.value).filter(
          ([store]) => !removedStores.includes(store as Store["slug"])
        )
      );
    }

    newStores.forEach(store => {
      if (!storePlatforms.value[store]) {
        storePlatforms.value = {
          ...storePlatforms.value,
          [store]: { crossplayPlatforms: [] },
        };
      }
    });
  },
  { deep: true }
);
</script>

<template>
  <div>
    <div class="form__group">
      <TheSelect
        v-model="category"
        :options="
          CATEGORIES.map(category => ({
            label: category.name,
            value: category.pointer,
          }))
        "
        label="Category"
      />
    </div>

    <GameCrossplayInformationForm v-model="crossplayInformation" />

    <fieldset>
      <legend>Is the game free to play?</legend>
      <div class="tw:space-y-2">
        <label class="tw:flex tw:items-center tw:gap-2 tw:cursor-pointer">
          <input
            v-model="freeToPlay"
            type="checkbox"
          />
          Yes
        </label>
      </div>
    </fieldset>

    <fieldset>
      <legend>Game Modes</legend>
      <p class="tw:text-sm tw:text-text-muted tw:mb-4">
        Select at least one game mode that the game supports.
      </p>
      <TheSelect
        v-model="gameModes"
        :options="
          sessionGameModes.map(mode => ({
            label: mode.name,
            value: mode.id,
          }))
        "
        placeholder="Select game modes..."
        multiple
      />
    </fieldset>

    <fieldset>
      <legend>Tags</legend>
      <p class="tw:text-sm tw:text-text-muted tw:mb-4">
        Select tags that best describe the game.
      </p>
      <TheSelect
        v-model="tags"
        :options="
          sessionTags.map(tag => ({
            label: tag.name,
            value: tag.id,
          }))
        "
        placeholder="Select tags..."
        multiple
      />
    </fieldset>

    <fieldset>
      <legend>Platforms</legend>
      <p class="tw:text-sm tw:text-text-muted tw:mb-4">
        Choose compatible platforms for the game. Groups specify which platforms
        can play together.
        <strong class="tw:inline-block"
          >If the game doesn't support cross-play, list each platform in its own
          group.</strong
        >
      </p>
      <div
        v-for="(_, groupIndex) in platformGroups"
        :key="groupIndex"
        class="tw:flex tw:items-center tw:gap-2 tw:mb-4 tw:last-of-type:mb-0"
      >
        <div class="tw:flex-1">
          <PlatformSelect
            v-model="platformGroups[groupIndex]"
            :label="`Group ${groupIndex + 1}`"
            multiple
            :exclude-platforms="getExcludedPlatforms(groupIndex)"
          />
          <p
            v-if="errors[`platformGroups.${groupIndex}`]"
            class="tw:text-sm tw:text-error tw:mt-1"
            aria-live="polite"
          >
            {{ errors[`platformGroups.${groupIndex}`] }}
          </p>
        </div>
        <CloseButton
          v-if="platformGroups.length > 1"
          size="lg"
          @click="removePlatformGroup(groupIndex)"
        />
      </div>

      <TheButton
        class="tw:mt-4"
        type="button"
        size="sm"
        variant="secondary"
        :disabled="
          selectedPlatformGroups[selectedPlatformGroups.length - 1]?.length ===
            0 || allSelected
        "
        @click="addPlatformGroup"
      >
        Add Platform Group
      </TheButton>
    </fieldset>

    <fieldset :disabled="!platformsWithPC?.length">
      <legend class="tw:text-lg tw:font-medium tw:mb-2">PC Stores</legend>
      <p class="tw:text-sm tw:text-text-muted tw:mb-4">
        Select PC stores where the game is available and specify which platforms
        can play with each store's version.
        <strong class="tw:inline-block"
          >If the store doesn't support cross-play, leave the box empty.</strong
        >
      </p>
      <div class="tw:space-y-4">
        <div
          v-for="store in SUPPORTED_STORES"
          :key="store.slug"
          class="tw:space-y-1"
        >
          <label class="tw:flex tw:items-center tw:gap-2">
            <input
              :id="store.slug"
              v-model="stores"
              type="checkbox"
              class="checkbox"
              :value="store.slug"
            />
            <span>{{ store.name }}</span>
          </label>

          <div
            v-if="stores.includes(store.slug)"
            class="tw:space-y-2"
          >
            <!-- Store URL Input -->
            <div>
              <input
                type="url"
                :placeholder="`${store.name} store URL`"
                class="input tw:w-full"
                :value="storePlatforms[store.slug]?.storeUrl"
                @input="
                  updateStorePlatforms(store.slug, {
                    ...storePlatforms[store.slug],
                    storeUrl: ($event.target as HTMLInputElement).value,
                  })
                "
              />
              <p
                v-if="errors[`storePlatforms.${store.slug}.url`]"
                class="tw:text-sm tw:text-error tw:mt-1"
                aria-live="polite"
              >
                {{ errors[`storePlatforms.${store.slug}.url`] }}
              </p>
            </div>

            <!-- Crossplay Platforms Select -->
            <PlatformSelect
              :model-value="
                storePlatforms[store.slug]?.crossplayPlatforms ?? []
              "
              :label="`Select platforms that ${store.name} version can play with`"
              multiple
              :include-platforms="
                platformsWithPC?.filter(platform => platform !== 6)
              "
              @update:model-value="
                updateStorePlatforms(store.slug, {
                  ...storePlatforms[store.slug],
                  crossplayPlatforms: (Array.isArray($event)
                    ? $event
                    : [$event]
                  ).filter((n): n is number => typeof n === 'number'),
                })
              "
            />
            <p
              v-if="errors[`storePlatforms.${store.slug}`]"
              class="tw:text-sm tw:text-error tw:mt-1"
              aria-live="polite"
            >
              {{ errors[`storePlatforms.${store.slug}`] }}
            </p>
          </div>
        </div>
      </div>
    </fieldset>
  </div>
</template>
