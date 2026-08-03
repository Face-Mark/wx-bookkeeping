import { defineStore } from "pinia";
import { ref, computed } from "vue";
import { DEFAULT_USER, type UserProfile } from "@/types";
import { storageGet, storageSet } from "@/services/storage";

export const useUserStore = defineStore("user", () => {
  const profile = ref<UserProfile>({ ...DEFAULT_USER });

  const isLoggedIn = computed(() => profile.value.loggedIn);

  function load() {
    profile.value = {
      ...DEFAULT_USER,
      ...storageGet<Partial<UserProfile>>("user_profile", {}),
    };
  }

  function loginMock(nickName = "微信用户") {
    profile.value = {
      ...profile.value,
      nickName,
      avatarUrl: "",
      loggedIn: true,
      openId: `mock_${Date.now()}`,
    };
    storageSet("user_profile", profile.value);
  }

  function logout(clearCloudCache = false) {
    profile.value = {
      ...DEFAULT_USER,
      nickName: clearCloudCache ? "未登录用户" : profile.value.nickName,
    };
    storageSet("user_profile", profile.value);
  }

  return {
    profile,
    isLoggedIn,
    token: computed(() => (profile.value.loggedIn ? profile.value.openId || "1" : "")),
    nickname: computed(() => profile.value.nickName),
    load,
    loginMock,
    logout,
    setToken() {},
    setNickname(value: string) {
      profile.value.nickName = value;
      storageSet("user_profile", profile.value);
    },
  };
});
