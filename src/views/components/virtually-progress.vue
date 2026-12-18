<!--
 * @file virtually-progress
 * @description 虚构的进度条
-->
<template>
    <div class="virtually-progress">
        <el-progress v-bind="progressAttributes" :percentage="percentage" />
        <div class="tips-text"><slot></slot></div>
    </div>
</template>
<script setup lang="ts">
import { type ProgressProps } from "element-plus";
import { type PropType, onUnmounted, ref, watch, onMounted, computed } from "vue";

const props = defineProps({
    // 真实任务完成后，虚拟进度会加速并收敛到 100%。
    finished: {
        type: Boolean,
        default: false
    },
    // 未完成任务时每次推进的基础比例，必须位于 0 和 1 之间。
    ratio: {
        type: Number,
        default: 0.1,
        validator: function (value: number) {
            return value < 1 && value > 0;
        }
    },
    // 推进定时器间隔，数值越小动画越频繁。
    time: {
        type: Number,
        default: 500
    },
    progress: {
        type: Object as PropType<ProgressProps>,
        default: function () {
            return {};
        }
    }
});

// 仅在虚拟进度达到 100% 后通知父组件，避免过早结束任务展示。
const emits = defineEmits(["afterFinished"]);

// 当前展示进度，真实任务完成前最高保持在 99%。
const percentage = ref(0);

// 用于在重启和卸载时清理进度推进定时器。
let timeIntervalId = 0;

// 默认启用条内文字和紧凑高度，同时允许调用方覆盖其他属性。
const progressAttributes = computed<ProgressProps>(() => {
    return Object.assign({ textInside: true, strokeWidth: 26 }, props.progress);
});

/**
 * 启动虚拟进度条动画，组件挂载或实际任务重新开始时触发。
 * @returns 无返回值；会重置进度、清理旧定时器，并根据实际完成状态推进进度与触发完成事件。
 */
const start = function () {
    percentage.value = 0;
    if (timeIntervalId) {
        window.clearInterval(timeIntervalId);
    }
    let ratio = props.ratio;
    let times = 0;
    timeIntervalId = window.setInterval(() => {
        ++times;
        if (percentage.value === 100) {
            window.clearInterval(timeIntervalId);
            timeIntervalId = 0;
            // 进度条动画执行完成
            emits("afterFinished");
            return;
        } else if (percentage.value > 95 && props.finished) {
            percentage.value = 100;
            return;
        } else if (props.finished) {
            // 当前实际动作已经执行完成，这里加快精度条成长
            ratio = 1;
        } else if (percentage.value > 80) {
            ratio = 2 * props.ratio;
        } else {
            ratio = props.ratio * (times % 10);
        }
        percentage.value = parseInt((percentage.value + (99 - percentage.value) * ratio * Math.random()).toFixed(4), 10);
    }, props.time);
};

/**
 * 监听实际任务完成状态，任务重新变为未完成时重启虚拟进度。
 * @returns 无返回值；会在 finished 为 false 时调用 start 重置进度动画。
 */
watch(
    () => props.finished,
    value => {
        if (!value) {
            start();
        }
    }
);

/**
 * 组件挂载后立即启动虚拟进度动画。
 * @returns 无返回值；会调用 start 初始化定时推进逻辑。
 */
onMounted(() => {
    start();
});

/**
 * 组件卸载时清理进度条定时器。
 * @returns 无返回值；会清除仍在运行的定时器以避免卸载后继续更新状态。
 */
onUnmounted(() => {
    if (timeIntervalId) {
        window.clearInterval(timeIntervalId);
    }
});
</script>
<style lang="scss" scoped>
.virtually-progress {
    width: 100%;

    .tips-text {
        padding-top: 12px;
        text-align: center;
        font-size: 12px;
    }
}
</style>
