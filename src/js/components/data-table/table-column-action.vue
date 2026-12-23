<template>
    <div class="cms-table-column-action">
        <el-button v-for="(button, index) in showStatusButtons" :key="(button.handleCode || '') + '_' + index" v-bind="button" @click="clickHandle(button)">
            {{ button.contents }}
        </el-button>
        <el-dropdown v-if="hideStatusButtons.length" popper-class="custom-action-dropdown" @command="dropdownCommandHandle">
            <span><i class="icomoon-more"></i></span>
            <template #dropdown>
                <el-dropdown-menu>
                    <el-dropdown-item v-for="(button, index) in hideStatusButtons" :key="(button.handleCode || '') + '_' + index" :command="index">
                        <el-icon v-if="button.loading" class="is-loading"><Loading /></el-icon>
                        {{ button.contents }}
                    </el-dropdown-item>
                </el-dropdown-menu>
            </template>
        </el-dropdown>
    </div>
</template>

<script setup>
import { ref, computed, watch, markRaw } from "vue";
import { Loading } from "@element-plus/icons-vue";
import logs from "@js/services/logs";

/* global defineOptions */
defineOptions({ name: "table-column-action" });
const props = defineProps({
    buttons: { type: Array, default: () => [] },
    row: { type: Object, default: () => ({}) },
    maxNumShow: { type: Number, default: 3 }
});

const actionButtons = ref([]);

const showStatusButtons = computed(() => {
    return actionButtons.value.filter(button => button.isShow);
});

const hideStatusButtons = computed(() => {
    return actionButtons.value.filter(button => !button.isShow);
});

const initActionButtons = () => {
    actionButtons.value = [];
    props.buttons.forEach(button => {
        if (!button.display || button.display(props.row)) {
            button = Object.assign({ loading: false, isShow: true, link: true, type: "primary" }, button);
            if (button.icon && typeof button.icon === "object") {
                button.icon = markRaw(button.icon);
            }
            actionButtons.value.push(button);
        }
    });
    if (props.maxNumShow && actionButtons.value.length > props.maxNumShow) {
        actionButtons.value.slice(props.maxNumShow).forEach(button => {
            button.isShow = false;
        });
    }
};

const clickHandle = async button => {
    if (button.loading) {
        return;
    }
    button.loading = true;
    try {
        if (button.click) {
            await button.click(props.row, button);
        }
    } catch (error) {
        logs.error(error);
    }
    button.loading = false;
};

// dropdown 按钮点击事件
const dropdownCommandHandle = function (index) {
    clickHandle(actionButtons.value[showStatusButtons.value.length + index]);
};

watch(
    () => [props.buttons, props.row],
    () => {
        initActionButtons();
    },
    { immediate: true, deep: true }
);
</script>
