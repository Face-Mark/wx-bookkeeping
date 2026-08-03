/** 全局请求封装占位，后续按业务补充 baseURL / 拦截器 */
const BASE_URL = "";

type RequestOptions = UniApp.RequestOptions & {
  /** 是否携带 token，默认 true */
  auth?: boolean;
};

export function request<T = unknown>(options: RequestOptions): Promise<T> {
  const { auth = true, header = {}, ...rest } = options;

  return new Promise((resolve, reject) => {
    uni.request({
      url: `${BASE_URL}${rest.url}`,
      header: {
        "Content-Type": "application/json",
        ...header,
      },
      ...rest,
      success: (res) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data as T);
        } else {
          reject(res);
        }
      },
      fail: reject,
    });
  });
}
