import { reactive, ref } from "vue";

export interface AppModalOptions {
  title?: string;
  content?: string;
  confirmText?: string;
  cancelText?: string;
  confirmColor?: string;
  showCancel?: boolean;
  editable?: boolean;
  placeholderText?: string;
  success?: (res: {
    confirm: boolean;
    cancel: boolean;
    content?: string;
  }) => void;
}

type Resolver = (res: {
  confirm: boolean;
  cancel: boolean;
  content?: string;
}) => void;

export const modalState = reactive({
  show: false,
  title: "",
  content: "",
  confirmText: "确定",
  cancelText: "取消",
  confirmColor: "#2b6cb0",
  showCancel: true,
  editable: false,
  placeholderText: "",
  input: "",
});

/** 页面栈中注册的弹层宿主，只让最上层实例真正渲染，避免重复遮罩 */
const hostStack = ref<number[]>([]);
let hostSeq = 0;

export function registerDialogHost(): number {
  const id = ++hostSeq;
  hostStack.value = [...hostStack.value, id];
  return id;
}

export function unregisterDialogHost(id: number) {
  hostStack.value = hostStack.value.filter((x) => x !== id);
}

export function isTopDialogHost(id: number) {
  const stack = hostStack.value;
  return stack.length > 0 && stack[stack.length - 1] === id;
}

let resolver: Resolver | null = null;

function finish(confirm: boolean) {
  const res = {
    confirm,
    cancel: !confirm,
    content: modalState.editable ? modalState.input : undefined,
  };
  modalState.show = false;
  const r = resolver;
  resolver = null;
  r?.(res);
  return res;
}

export function resolveModal(confirm: boolean) {
  return finish(confirm);
}

/** 圆角自定义弹窗，API 对齐 uni.showModal（含 editable） */
export function showModal(
  options: AppModalOptions
): Promise<{ confirm: boolean; cancel: boolean; content?: string }> {
  modalState.title = options.title || "";
  modalState.content = options.content || "";
  modalState.confirmText = options.confirmText || "确定";
  modalState.cancelText = options.cancelText || "取消";
  modalState.confirmColor = options.confirmColor || "#2b6cb0";
  modalState.showCancel = options.showCancel !== false;
  modalState.editable = !!options.editable;
  modalState.placeholderText = options.placeholderText || "请输入";
  modalState.input = "";
  modalState.show = true;

  return new Promise((resolve) => {
    resolver = (res) => {
      options.success?.(res);
      resolve(res);
    };
  });
}
