<!-- 图片预览，支持普通图片和 SVGA 动画 -->
<template>
    <div class="cms-image-preview" :style="containerStyle">
        <el-image v-if="!isSvga" :src="src" :fit="fit" :preview-src-list="previewSrcList" :preview-teleported="true" @error="emits('error', $event)" @load="emits('load', $event)">
            <template #error><div class="cms-image-preview__fallback">图片加载失败</div></template>
        </el-image>
        <div v-else class="cms-image-preview__svga">
            <div v-if="errorMessage" class="cms-image-preview__fallback">{{ errorMessage }}</div>
            <div v-else-if="isLoading" class="cms-image-preview__loading">SVGA 加载中...</div>
            <canvas ref="svgaCanvasRef"></canvas>
        </div>
    </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { ElImage } from "element-plus";
import { Parser, Player } from "svga";

/* global defineOptions */
defineOptions({ name: "image-preview" });
const props = defineProps({
    src: { type: String, default: "" },
    fit: { type: String, default: "contain" },
    width: { type: [String, Number], default: null },
    height: { type: [String, Number], default: null },
    autoplay: { type: Boolean, default: true },
    loops: { type: Number, default: 0 },
    previewSrcList: { type: Array, default: () => [] }
});

const emits = defineEmits(["load", "error"]);
const svgaCanvasRef = ref(null);
const errorMessage = ref("");
const isLoading = ref(false);
const videoSize = ref(null);
let svgaPlayer = null;
let svgaParser = null;

const isSvga = computed(() => /\.svga(?:$|[?#])/i.test(props.src));
const toCssSize = value => (typeof value === "number" || /^\d+$/.test(String(value)) ? `${value}px` : value);
const containerStyle = computed(() => {
    const width = props.width || videoSize.value?.width || 0;
    const height = props.height || videoSize.value?.height || 0;
    if (!width || !height) return {};
    return {
        width: toCssSize(width),
        height: toCssSize(height),
        aspectRatio: `${videoSize.value?.width || width} / ${videoSize.value?.height || height}`
    };
});

const clearPlayer = () => {
    svgaPlayer?.stop();
    svgaPlayer?.clear();
    svgaPlayer?.destroy();
    svgaParser?.destroy();
    svgaPlayer = null;
    svgaParser = null;
};

const loadSvga = async () => {
    clearPlayer();
    errorMessage.value = "";
    isLoading.value = false;
    videoSize.value = null;
    if (!isSvga.value || !props.src || !svgaCanvasRef.value) return;
    await nextTick();
    isLoading.value = true;
    try {
        const parser = new Parser();
        const videoItem = await parser.load(props.src);
        videoSize.value = videoItem.videoSize;
        const player = new Player({ container: svgaCanvasRef.value, loop: props.loops });
        await player.mount(videoItem);
        if (svgaPlayer !== null) return;
        svgaPlayer = player;
        svgaParser = parser;
        if (props.autoplay) player.start();
        isLoading.value = false;
        emits("load", videoItem);
    } catch (error) {
        isLoading.value = false;
        errorMessage.value = `SVGA 播放器初始化失败：${error?.message || "未知错误"}`;
        emits("error", error);
    }
};

watch(() => [props.src, props.autoplay, props.loops], loadSvga, { immediate: true });
onMounted(loadSvga);
onBeforeUnmount(clearPlayer);
</script>

<style lang="scss" scoped>
.cms-image-preview {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;

    .el-image,
    &__svga {
        width: 100%;
        height: 100%;
    }

    &__svga {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
    }

    &__fallback,
    &__loading {
        position: absolute;
        z-index: 1;
        color: #909399;
        font-size: 12px;
    }

    canvas {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: contain;
    }
}
</style>
