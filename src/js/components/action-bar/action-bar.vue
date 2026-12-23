<!-- 列表操作栏 -->
<template>
    <div class="cms-action-bar-panel">
        <slot v-if="align === 'right' || align === 'center'"></slot>
        <div v-if="actionButtons.length" class="buttons-panel" :style="{ textAlign: align }">
            <template v-for="(button, index) in actionButtons" :key="(button.handleCode || '') + '_' + index">
                <slot v-if="button.slot" :name="button.slot" :button="button"></slot>
                <el-button v-else v-bind="button" @click="clickHandle(button)">
                    <template v-if="button.customIcon">
                        <i v-if="typeof button.customIcon === 'string'" :class="[button.customIcon]"></i>
                        <el-icon v-else><component :is="button.customIcon" /></el-icon>
                    </template>
                    {{ button.contents }}
                </el-button>
            </template>
        </div>
        <slot v-if="align === 'left'"></slot>
    </div>
</template>

<script setup>
import { ref, watch, markRaw } from "vue";
import { dataStore } from "@js/stores/";
import logs from "@js/services/logs";

/* global defineOptions */
defineOptions({ name: "action-bar" });
const props = defineProps({
    buttons: { type: Array, default: () => [] },
    selectRows: { type: Array, default: () => [] },
    align: { type: String, default: "left" },
    pageName: { type: String, default: "" }
});

const actionButtons = ref([]);
const store = dataStore();

// 当前页面带权限编码的按钮必须通过按钮权限校验。
const hasPermission = button => {
    if (!button.handleCode || !props.pageName) return true;
    const permissions = store.buttonPermissions?.[props.pageName];
    return !permissions || permissions.includes(button.handleCode);
};

// 复制按钮配置并初始化内部 loading 状态。
const initActionButtons = () => {
    actionButtons.value = props.buttons
        .filter(button => button.isShow !== false && hasPermission(button))
        .map(button => {
            const item = Object.assign({ loading: false }, button);
            if (item.customIcon && typeof item.customIcon === "object") item.customIcon = markRaw(item.customIcon);
            if (item.icon && typeof item.icon === "object") item.icon = markRaw(item.icon);
            return item;
        });
};

// 异步点击期间锁定按钮，异常时也恢复 loading。
const clickHandle = async button => {
    if (button.loading || typeof button.click !== "function") return;
    button.loading = true;
    try {
        await button.click(props.selectRows, button);
    } catch (error) {
        logs.error(error);
    } finally {
        button.loading = false;
    }
};

watch(() => [props.buttons, props.pageName], initActionButtons, { deep: true, immediate: true });

defineExpose({
    // 页面可通过此入口根据选中行动态修改按钮属性。
    changeButtons(callback) {
        if (typeof callback === "function") {
            callback(actionButtons.value);
        } else {
            logs.warn("callback 必须是一个函数");
        }
    }
});
</script>
