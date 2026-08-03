import { defineStore } from "pinia";
import { ref } from "vue";
import {
  DEFAULT_SETTINGS,
  type AppSettings,
} from "@/types";
import { storageGet, storageSet, ensureSchema } from "@/services/storage";

export const useAppStore = defineStore("app", () => {
  const appName = ref("记账双记");
  const settings = ref<AppSettings>({ ...DEFAULT_SETTINGS });
  const bootstrapped = ref(false);

  function load() {
    ensureSchema();
    settings.value = {
      ...DEFAULT_SETTINGS,
      ...storageGet<Partial<AppSettings>>("app_settings", {}),
    };
    bootstrapped.value = true;
  }

  function saveSettings(patch: Partial<AppSettings>) {
    settings.value = { ...settings.value, ...patch };
    storageSet("app_settings", settings.value);
  }

  return {
    appName,
    settings,
    bootstrapped,
    load,
    saveSettings,
  };
});
