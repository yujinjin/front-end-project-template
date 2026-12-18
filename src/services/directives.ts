/**
 * @file 页面级自定义指令
 * @description 提供基于页面和操作 code 的按钮权限控制，权限不足时通过隐藏元素避免误操作。
 */
import { type Directive, type DirectiveBinding } from "vue";
import { storeToRefs } from "pinia";
import { dataStore } from "@/stores";

export default <Record<string, Directive>>{
    /**
     * 根据页面按钮权限控制元素显示状态。
     * @param el 绑定指令的 DOM 元素。
     * @param binding 指令绑定值，需包含 pageName 和 value；缺少 binding.value 或 value 时不改变元素状态，pageName 缺失时无法命中权限。
     * @returns 无返回值；仅根据权限更新元素 display 样式。
     */
    permission: function (el: HTMLElement, binding: DirectiveBinding) {
        if (!binding.value) {
            return;
        }
        const { pageName, value } = binding.value as { pageName: string; value: string };
        if (!value) {
            return;
        }
        const store = dataStore();
        const { buttonPermissions } = storeToRefs(store);
        el.style.display = buttonPermissions.value[pageName]?.includes(value) ? "" : "none";
    }
};
