<script setup>
import { ref } from 'vue';
import { useSpeedCamera } from '../composables/useSpeedCamera';

const {
  waypoints,
  addDestination,
  removeWaypoint,
  clearWaypointCoords,
  mapContainer,
  isLoadingCameras,
  cameraCount,
  currentZoom,
  MIN_ZOOM_FOR_FETCH,
  initAutocomplete,
  initMap,
  mapClickTarget,
  toggleMapClickTarget,
  cancelMapClick,
  isReverseGeocoding,
  canCalculateRoute,
  isCalculatingRoute,
  routeError,
  routeDistance,
  routeDuration,
  routeDrawn,
  camerasOnRoute,
  calculateRoute,
  clearRoute,
} = useSpeedCamera();

const showHelp = ref(false);

initMap();

// Label helpers
function waypointLabel(index) {
  if (index === 0) return 'A';
  if (index === waypoints.value.length - 1) return 'B';
  return String.fromCharCode(66 + index - 1);
}

function waypointRing(index) {
  if (index === 0) return 'bg-blue-500 ring-blue-500/30';
  if (index === waypoints.value.length - 1) return 'bg-rose-500 ring-rose-500/30';
  return 'bg-amber-400 ring-amber-400/30';
}

function connectorColor(wp) {
  return wp.lat !== null ? 'bg-blue-300/70 dark:bg-blue-600/60' : 'bg-slate-200 dark:bg-slate-600';
}

function isMapClickActive(id) {
  return mapClickTarget.value === id;
}
</script>

<template>
  <div class="flex h-full bg-slate-100/60 dark:bg-slate-900
              [font-family:-apple-system,BlinkMacSystemFont,'SF_Pro_Text','Segoe_UI',sans-serif]">

    <!-- ── Left Panel ──────────────────────────────────────────────────────── -->
    <div class="w-[440px] shrink-0 flex flex-col gap-3 p-3 overflow-hidden">

      <!-- Header card -->
      <div class="rounded-3xl bg-white/70 dark:bg-slate-800/60 backdrop-blur-2xl
                  ring-1 ring-slate-900/5 dark:ring-white/10 shadow-sm
                  px-5 py-4 flex items-center justify-between shrink-0">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600
                      flex items-center justify-center text-white shadow-lg shadow-blue-500/25">
            <Icon name="lucide:route" class="w-5 h-5"/>
          </div>
          <div>
            <h2 class="text-[15px] font-semibold tracking-tight text-slate-900 dark:text-white">Route Planner</h2>
            <p class="text-xs text-slate-500 dark:text-slate-400">Plan your route &amp; spot cameras</p>
          </div>
        </div>
        <button
            @click="showHelp = !showHelp"
            aria-label="How to use"
            class="w-9 h-9 flex items-center justify-center rounded-2xl transition active:scale-90"
            :class="showHelp
            ? 'bg-blue-500 text-white shadow-md shadow-blue-500/25'
            : 'bg-slate-100/80 dark:bg-slate-700/60 text-slate-500 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700'"
        >
          <Icon name="lucide:help-circle" class="w-[18px] h-[18px]"/>
        </button>
      </div>

      <!-- How to Use panel -->
      <Transition name="pop">
        <div v-if="showHelp"
             class="rounded-3xl bg-blue-50/80 dark:bg-blue-950/40 backdrop-blur-2xl
                 ring-1 ring-blue-200/60 dark:ring-blue-800/50 px-5 py-4 shrink-0">
          <p class="text-[11px] font-bold text-blue-600 dark:text-blue-300 uppercase tracking-[0.15em] mb-3">How to
            Use</p>
          <ol class="space-y-3 text-[13px] text-slate-600 dark:text-slate-300">
            <li class="flex gap-3">
              <span
                  class="w-6 h-6 rounded-full bg-white dark:bg-slate-800 ring-1 ring-blue-200 dark:ring-blue-700 text-blue-600 dark:text-blue-300 flex items-center justify-center text-[11px] font-bold shrink-0">1</span>
              <span><strong class="font-semibold text-slate-800 dark:text-slate-100">Type an address</strong> in the start field — suggestions appear as you type.</span>
            </li>
            <li class="flex gap-3">
              <span
                  class="w-6 h-6 rounded-full bg-white dark:bg-slate-800 ring-1 ring-blue-200 dark:ring-blue-700 text-blue-600 dark:text-blue-300 flex items-center justify-center text-[11px] font-bold shrink-0">2</span>
              <span>Or tap the <strong class="font-semibold text-slate-800 dark:text-slate-100">pin</strong> and click the map to drop a point.</span>
            </li>
            <li class="flex gap-3">
              <span
                  class="w-6 h-6 rounded-full bg-white dark:bg-slate-800 ring-1 ring-blue-200 dark:ring-blue-700 text-blue-600 dark:text-blue-300 flex items-center justify-center text-[11px] font-bold shrink-0">3</span>
              <span>Set a <strong class="font-semibold text-slate-800 dark:text-slate-100">destination</strong> — the route draws automatically.</span>
            </li>
            <li class="flex gap-3">
              <span class="w-6 h-6 rounded-full bg-rose-500 text-white flex items-center justify-center shrink-0">
                <Icon name="lucide:alert-triangle" class="w-3 h-3"/>
              </span>
              <span><strong class="text-rose-600 dark:text-rose-400 font-semibold">Red dots</strong> are speed cameras — tap any for details.</span>
            </li>
          </ol>
          <div
              class="mt-4 pt-3 border-t border-blue-200/60 dark:border-blue-800/50 flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Icon name="lucide:info" class="w-4 h-4 mt-0.5 shrink-0 text-blue-400"/>
            Zoom past level {{ MIN_ZOOM_FOR_FETCH }} to see individual cameras.
          </div>
        </div>
      </Transition>

      <!-- Waypoints card (scrollable) -->
      <div class="flex-1 min-h-0 rounded-3xl bg-white/70 dark:bg-slate-800/60 backdrop-blur-2xl
                  ring-1 ring-slate-900/5 dark:ring-white/10 shadow-sm flex flex-col overflow-hidden">
        <div class="px-4 py-4 space-y-1 overflow-y-auto flex-1">

          <div v-for="(wp, index) in waypoints" :key="wp.id" class="flex gap-2.5">
            <!-- Dot + connector -->
            <div class="flex flex-col items-center pt-2.5 shrink-0" style="width:24px">
              <div
                  class="w-6 h-6 rounded-full flex items-center justify-center text-white text-[11px] font-bold ring-4 shrink-0"
                  :class="waypointRing(index)"
              >{{ waypointLabel(index) }}
              </div>
              <div v-if="index < waypoints.length - 1"
                   class="w-0.5 flex-1 my-1 min-h-[14px] rounded-full"
                   :class="connectorColor(wp)"
              ></div>
            </div>

            <!-- Input + actions -->
            <div class="flex-1 pb-1.5">
              <div class="flex items-center gap-1.5">
                <div class="relative flex-1">
                  <input
                      :ref="(el) => { if (el) initAutocomplete(el, wp) }"
                      v-model="wp.value"
                      :placeholder="index === 0 ? 'Choose starting point' : index === waypoints.length - 1 ? 'Choose destination' : 'Add stop'"
                      :readonly="isMapClickActive(wp.id)"
                      class="w-full bg-slate-100/70 dark:bg-slate-900/50 rounded-2xl px-3.5 py-2.5 text-[13px] outline-none transition text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 pr-8 ring-1"
                      :class="[
                      isMapClickActive(wp.id)
                        ? 'ring-2 ring-blue-400 bg-blue-50/70 dark:bg-blue-900/20 cursor-crosshair'
                        : wp.lat !== null
                          ? 'ring-blue-300/70 dark:ring-blue-600/60 focus:ring-2 focus:ring-blue-500'
                          : 'ring-slate-200/70 dark:ring-slate-700 focus:ring-2 focus:ring-blue-500'
                    ]"
                  />
                  <Icon v-if="wp.lat !== null && !isMapClickActive(wp.id)"
                        name="lucide:check-circle-2"
                        class="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-500 pointer-events-none"/>
                  <div v-else-if="isReverseGeocoding && isMapClickActive(wp.id)"
                       class="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin pointer-events-none"></div>
                </div>

                <!-- Map-pin select -->
                <button
                    @click="toggleMapClickTarget(wp.id)"
                    :title="isMapClickActive(wp.id) ? 'Cancel (Esc)' : 'Pick on map'"
                    class="w-10 h-10 flex items-center justify-center rounded-2xl transition shrink-0 active:scale-90"
                    :class="isMapClickActive(wp.id)
                    ? 'bg-blue-500 text-white shadow-md shadow-blue-500/25'
                    : 'bg-slate-100/80 dark:bg-slate-700/60 text-slate-400 dark:text-slate-400 hover:text-blue-500 hover:bg-slate-200/80 dark:hover:bg-slate-700'"
                >
                  <Icon name="lucide:map-pin" class="w-[18px] h-[18px]"/>
                </button>

                <!-- Clear filled waypoint -->
                <button v-if="wp.lat !== null"
                        @click="clearWaypointCoords(wp.id)"
                        aria-label="Clear point"
                        class="w-10 h-10 flex items-center justify-center rounded-2xl bg-slate-100/80 dark:bg-slate-700/60 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/30 transition shrink-0 active:scale-90"
                >
                  <Icon name="lucide:x" class="w-4 h-4"/>
                </button>

                <!-- Remove middle stop -->
                <button v-else-if="waypoints.length > 2 && index !== 0 && index !== waypoints.length - 1"
                        @click="removeWaypoint(wp.id)"
                        aria-label="Remove stop"
                        class="w-10 h-10 flex items-center justify-center rounded-2xl bg-slate-100/80 dark:bg-slate-700/60 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/30 transition shrink-0 active:scale-90"
                >
                  <Icon name="lucide:trash-2" class="w-4 h-4"/>
                </button>
              </div>
            </div>
          </div>

          <!-- Add stop -->
          <div class="pl-[34px] pt-1">
            <button
                @click="addDestination"
                class="flex items-center gap-2 text-[13px] font-medium text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition py-1"
            >
              <span class="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-700/60 flex items-center justify-center">
                <Icon name="lucide:plus" class="w-3.5 h-3.5"/>
              </span>
              Add stop
            </button>
          </div>

          <!-- Route error -->
          <div v-if="routeError"
               class="mt-2 flex items-start gap-2 bg-rose-50/80 dark:bg-rose-950/40 ring-1 ring-rose-200/60 dark:ring-rose-800/50 text-rose-600 dark:text-rose-300 rounded-2xl px-3.5 py-2.5 text-[13px]">
            <Icon name="lucide:alert-circle" class="w-4 h-4 mt-0.5 shrink-0"/>
            {{ routeError }}
          </div>

          <!-- Route summary -->
          <div v-if="routeDrawn && routeDistance"
               class="mt-3 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 text-white p-4 shadow-lg shadow-blue-500/20">
            <div class="flex items-center justify-between mb-3">
              <p class="text-[11px] font-bold uppercase tracking-[0.15em] text-blue-100">Route Summary</p>
              <button @click="clearRoute"
                      class="text-[11px] text-blue-100 hover:text-white transition flex items-center gap-1">
                <Icon name="lucide:x" class="w-3.5 h-3.5"/>
                Clear
              </button>
            </div>
            <div class="grid grid-cols-3 gap-3">
              <div>
                <p class="text-[11px] text-blue-100/80 mb-0.5">Distance</p>
                <p class="font-bold text-base">{{ routeDistance }}</p>
              </div>
              <div class="px-3 border-x border-white/20">
                <p class="text-[11px] text-blue-100/80 mb-0.5">Duration</p>
                <p class="font-bold text-base">{{ routeDuration }}</p>
              </div>
              <div>
                <p class="text-[11px] text-blue-100/80 mb-0.5">Cameras</p>
                <p class="font-bold text-base flex items-center gap-1">
                  <Icon name="lucide:camera" class="w-3.5 h-3.5"/>
                  {{ camerasOnRoute }}
                </p>
              </div>
            </div>
          </div>
        </div>

        <!-- Actions -->
        <div class="p-3 space-y-2 border-t border-slate-200/60 dark:border-slate-700/60">
          <button
              @click="calculateRoute"
              :disabled="!canCalculateRoute || isCalculatingRoute"
              class="w-full flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-semibold transition active:scale-[0.98]"
              :class="canCalculateRoute && !isCalculatingRoute
              ? 'bg-slate-900 dark:bg-blue-600 text-white shadow-lg shadow-slate-900/15 dark:shadow-blue-600/25 hover:bg-slate-800 dark:hover:bg-blue-700'
              : 'bg-slate-100 dark:bg-slate-700/50 text-slate-400 dark:text-slate-500 cursor-not-allowed'"
          >
            <div v-if="isCalculatingRoute"
                 class="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin"></div>
            <Icon v-else name="lucide:navigation" class="w-4 h-4"/>
            {{ isCalculatingRoute ? 'Calculating…' : routeDrawn ? 'Recalculate' : 'Get Route' }}
          </button>
          <button v-if="routeDrawn"
                  @click="clearRoute"
                  class="w-full py-2.5 rounded-2xl text-[13px] font-medium text-slate-500 dark:text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 bg-slate-100/60 dark:bg-slate-700/40 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition"
          >
            Clear route &amp; reset
          </button>
        </div>
      </div>

      <!-- Status pill -->
      <div class="rounded-2xl bg-white/70 dark:bg-slate-800/60 backdrop-blur-2xl ring-1 ring-slate-900/5 dark:ring-white/10
                  px-4 py-2.5 text-[13px] text-slate-500 dark:text-slate-400 flex items-center justify-center gap-2 shrink-0">
        <template v-if="isLoadingCameras">
          <div class="w-3.5 h-3.5 border-2 border-blue-400 border-t-transparent rounded-full animate-spin"></div>
          Loading cameras…
        </template>
        <template v-else-if="currentZoom < MIN_ZOOM_FOR_FETCH">
          <Icon name="lucide:zoom-in" class="w-4 h-4"/>
          Zoom in to see cameras
        </template>
        <template v-else>
          <Icon name="lucide:camera" class="w-4 h-4 text-rose-500"/>
          <span class="font-semibold text-slate-700 dark:text-slate-200">{{ cameraCount }}</span>
          {{ routeDrawn ? 'along route' : 'in view' }}
        </template>
      </div>
    </div>

    <!-- ── Map ─────────────────────────────────────────────────────────────── -->
    <div class="relative flex-1 h-full p-3 pl-0">
      <div ref="mapContainer"
           class="w-full h-full rounded-3xl overflow-hidden ring-1 ring-slate-900/5 dark:ring-white/10 shadow-sm"></div>

      <!-- Map-click banner -->
      <Transition name="drop">
        <div v-if="mapClickTarget !== null"
             class="absolute top-6 left-1/2 -translate-x-1/2 bg-blue-600/90 backdrop-blur-xl text-white px-5 py-3 rounded-full shadow-xl shadow-blue-600/30 flex items-center gap-3 text-sm font-medium z-10">
          <Icon name="lucide:mouse-pointer-click" class="w-4 h-4 animate-pulse"/>
          Click the map to set the point
          <button @click="cancelMapClick"
                  class="ml-1 bg-white/20 hover:bg-white/30 rounded-full px-2.5 py-1 text-xs transition">Cancel
          </button>
        </div>
      </Transition>

      <!-- Geocoding overlay -->
      <Transition name="fade">
        <div v-if="isReverseGeocoding" class="absolute inset-3 pointer-events-none flex items-center justify-center">
          <div
              class="bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl rounded-2xl px-5 py-3 shadow-xl ring-1 ring-slate-900/5 dark:ring-white/10 flex items-center gap-3 text-sm text-slate-700 dark:text-slate-200">
            <div class="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            Getting address…
          </div>
        </div>
      </Transition>

      <!-- Calculating overlay -->
      <Transition name="fade">
        <div v-if="isCalculatingRoute"
             class="absolute inset-3 bg-slate-900/10 dark:bg-black/30 backdrop-blur-[2px] rounded-3xl flex items-center justify-center pointer-events-none">
          <div
              class="bg-white/85 dark:bg-slate-800/85 backdrop-blur-xl rounded-2xl px-6 py-4 shadow-xl ring-1 ring-slate-900/5 dark:ring-white/10 flex items-center gap-3 text-sm font-medium text-slate-700 dark:text-slate-200">
            <div class="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            Calculating route…
          </div>
        </div>
      </Transition>

      <!-- Idle hint -->
      <Transition name="fade">
        <div v-if="!routeDrawn && !isCalculatingRoute && mapClickTarget === null"
             class="absolute bottom-7 left-1/2 -translate-x-1/2 bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl ring-1 ring-slate-900/5 dark:ring-white/10 rounded-full px-5 py-2.5 text-[13px] text-slate-500 dark:text-slate-400 shadow-lg pointer-events-none whitespace-nowrap flex items-center gap-1.5">
          Type an address or tap
          <Icon name="lucide:map-pin" class="w-4 h-4 text-blue-500"/>
          then click the map
        </div>
      </Transition>
    </div>
  </div>
</template>

<style scoped>
.pop-enter-active,
.pop-leave-active {
  transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
  overflow: hidden;
}

.pop-enter-from,
.pop-leave-to {
  opacity: 0;
  transform: scale(0.96) translateY(-6px);
  max-height: 0;
}

.pop-enter-to,
.pop-leave-from {
  max-height: 500px;
}

.drop-enter-active,
.drop-leave-active {
  transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.drop-enter-from,
.drop-leave-to {
  opacity: 0;
  transform: translate(-50%, -12px);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
