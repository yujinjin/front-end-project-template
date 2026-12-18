<!--
 * @file html-editor
 * @description html编辑器
-->
<template>
    <div ref="containerRef" class="html-editor-container" :class="{ dragging: state.dragging }" @mousemove="dragMove" @mouseup="dragEnd" @mouseleave="dragEnd">
        <div class="left-panel" :style="{ width: state.split + '%' }">
            <div ref="editorRef" class="editor"></div>
            <div class="dragger" @mousedown.prevent="dragStart"></div>
        </div>
        <div ref="rightRef" class="right-panel" :style="{ width: 100 - state.split + '%' }">
            <div v-show="state.dragging" class="preview-size">{{ `${state.previewWidth}px x ${state.previewHeight}px` }}</div>
            <iframe ref="previewIFrameRef" frameborder="0" sandbox="allow-same-origin"></iframe>
        </div>
    </div>
</template>
<script setup lang="ts">
import { onMounted, onUnmounted, ref, reactive, watch, nextTick } from "vue";
import { useDebounceFn } from "@vueuse/core";
import * as monacoEditor from "monaco-editor";
// Monaco 按语言拆分 Worker，避免把所有编辑器语言代码打入首屏包。
/* eslint-disable import-x/default */
import editorWorker from "monaco-editor/esm/vs/editor/editor.worker?worker";
import jsonWorker from "monaco-editor/esm/vs/language/json/json.worker?worker";
import cssWorker from "monaco-editor/esm/vs/language/css/css.worker?worker";
import htmlWorker from "monaco-editor/esm/vs/language/html/html.worker?worker";
import tsWorker from "monaco-editor/esm/vs/language/typescript/ts.worker?worker";
/* eslint-enable import-x/default */
// 根据编辑器语言选择对应 Worker，未知语言回退到通用 Worker。
self.MonacoEnvironment = {
    getWorker(_, label) {
        if (label === "json") {
            return new jsonWorker();
        }
        if (label === "css" || label === "scss" || label === "less") {
            return new cssWorker();
        }
        if (label === "html" || label === "handlebars" || label === "razor") {
            return new htmlWorker();
        }
        if (label === "typescript" || label === "javascript") {
            return new tsWorker();
        }
        // 未匹配语言使用通用 Worker，保证自定义语言仍能初始化。
        return new editorWorker();
    }
};

// 编辑器内容通过 v-model 与父组件同步。
const modelValue = defineModel({ type: String, default: "" });

// 用于计算拖拽比例的编辑器容器。
const containerRef = ref<HTMLDivElement>();

// Monaco 挂载节点。
const editorRef = ref<HTMLDivElement>();

// 承载隔离 HTML 预览的 iframe。
const previewIFrameRef = ref<HTMLIFrameElement>();

// 用于计算预览区域尺寸的容器。
const rightRef = ref<HTMLDivElement>();

// 拖拽过程中的比例和预览尺寸状态。
const state = reactive({
    dragging: false,
    split: 50,
    previewHeight: 0,
    previewWidth: 0
});

// 本次拖拽的起始横坐标。
let startPosition = 0;

// 本次拖拽开始时的左右面板比例。
let startSplit = 0;

// Monaco 实例和卸载状态，用于生命周期清理与异步回调保护。
let editorInstance: monacoEditor.editor.IStandaloneCodeEditor | null = null;
let isUnmounted = false;

let isValueChanging = false;

/**
 * 将编辑器 HTML 内容写入右侧预览 iframe。
 * @param html 需要渲染到预览区域的 HTML 字符串。
 * @returns 无返回值；当预览文档未就绪时直接跳过，否则会替换预览区域内容。
 */
const updatePreviewContent = function (html: string) {
    const previewDocument = previewIFrameRef.value?.contentWindow?.document;
    if (!previewDocument?.body) {
        return;
    }
    previewDocument.body.innerHTML = html;
};

/**
 * 监听外部 v-model 变化并同步到 Monaco 编辑器与预览区。
 * @returns 无返回值；会在非内部编辑触发时更新编辑器内容和预览 HTML。
 */
watch(modelValue, newValue => {
    if (!isUnmounted && !isValueChanging && editorInstance && newValue !== editorInstance.getValue()) {
        editorInstance.setValue(newValue);
        updatePreviewContent(modelValue.value);
    }
});

/**
 * 重新计算右侧预览区域尺寸。
 * @returns 无返回值；会更新拖拽提示中展示的预览宽高。
 */
const changePreviewSize = function () {
    state.previewHeight = rightRef.value?.offsetHeight || 0;
    state.previewWidth = rightRef.value?.offsetWidth || 0;
};

/**
 * 开始拖拽左右面板分隔条，鼠标按下拖拽条时触发。
 * @param e 鼠标按下事件对象，用于记录拖拽起始横坐标。
 * @returns 无返回值；会进入拖拽状态、记录起始比例并刷新预览尺寸。
 */
const dragStart = function (e: MouseEvent) {
    state.dragging = true;
    startPosition = e.pageX;
    startSplit = state.split;
    changePreviewSize();
};

/**
 * 拖拽分隔条过程中调整编辑区与预览区宽度。
 * @param e 鼠标移动事件对象，用于计算当前分隔比例。
 * @returns 无返回值；未处于拖拽状态时跳过，否则会限制并更新分隔比例和预览尺寸。
 */
const dragMove = function (e: MouseEvent) {
    if (!state.dragging) {
        return;
    }
    const currentPosition = e.pageX;
    const totalWidth = containerRef.value?.offsetWidth || 0;
    const split: number = startSplit + parseFloat((((currentPosition - startPosition) / totalWidth) * 100).toFixed(2));
    if (split > 80) {
        state.split = 80;
    } else if (split < 20) {
        state.split = 20;
    } else {
        state.split = split;
    }
    changePreviewSize();
};

/**
 * 结束分隔条拖拽，鼠标松开或离开容器时触发。
 * @returns 无返回值；会退出拖拽状态。
 */
const dragEnd = function () {
    state.dragging = false;
};

/**
 * 组件挂载后初始化预览样式、Monaco 编辑器和内容变更监听。
 * @returns 无返回值；会创建编辑器实例、同步初始内容，并在编辑内容变化时防抖更新 v-model 与预览。
 */
onMounted(() => {
    if (editorInstance) {
        return;
    }

    const STYLES_CODE = `
        body {
            font-family: "Helvetica Neue", Helvetica, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "微软雅黑", Arial, sans-serif;
            font-size: 14px;
            color: #333333;
        }

        * {
            box-sizing: border-box;
            outline: none;
            scrollbar-color: #ddd #fafafa;
            scrollbar-track-color: #fafafa;
            scrollbar-width: thin;
        }
        /*滚动条整体样式*/
        ::-webkit-scrollbar {
            width: 6px; /*竖向滚动条的宽度*/
            height: 6px; /*横向滚动条的高度*/
        }
        ::-webkit-scrollbar-thumb {
            /*滚动条里面的小方块*/
            background: #ddd;
            border-radius: 5px;
        }
        ::-webkit-scrollbar-track {
            /*滚动条轨道的样式*/
            background: #fafafa;
            border-radius: 5px;
        }
    `;
    const style: HTMLStyleElement = document.createElement("style");
    // style.rel = "stylesheet";
    // style.type = "text/css";
    style.appendChild(document.createTextNode(STYLES_CODE));
    const previewDocument = previewIFrameRef.value?.contentWindow?.document;
    if (previewDocument?.head) {
        // 样式写入预览 iframe 而非宿主页面，避免编辑内容的 CSS 污染业务页面。
        previewDocument.head.appendChild(style);
    }

    // 编辑器只创建一次，后续内容同步通过 Monaco 监听器和 v-model 完成。
    editorInstance = monacoEditor.editor.create(editorRef.value!, {
        value: modelValue.value,
        language: "html",
        automaticLayout: true, // 自动布局
        theme: "vs-dark", // 官方自带三种主题vs, hc-black, or vs-dark
        minimap: {
            enabled: false // 关闭小地图
        }
        // lineNumbers: "off" // 隐藏控制行号
    });

    /**
     * 防抖同步编辑器内容到 v-model 和预览区。
     * @returns 无返回值；组件已卸载或编辑器不存在时跳过，否则会更新内容并重置内部变更标记。
     */
    const debouncedFn = useDebounceFn(() => {
        if (isUnmounted || !editorInstance) {
            return;
        }
        modelValue.value = editorInstance.getValue();
        // 编辑器输入采用同一份内容刷新预览，避免 v-model 更新时产生额外的回写循环。
        updatePreviewContent(editorInstance.getValue());
        // 等待本轮响应式更新完成后再解除内部变更标记，区分外部赋值和编辑器输入。
        nextTick(() => {
            if (!isUnmounted) {
                isValueChanging = false;
            }
        });
    }, 100);

    /**
     * 监听 Monaco 编辑器内容变化并触发防抖同步。
     * @returns 无返回值；会标记本次变更来自编辑器内部并延迟同步内容。
     */
    editorInstance.onDidChangeModelContent(() => {
        isValueChanging = true;
        debouncedFn();
    });

    if (modelValue.value) {
        updatePreviewContent(modelValue.value);
    }
});

/**
 * 组件卸载时销毁 Monaco 编辑器实例。
 * @returns 无返回值；会标记组件已卸载并释放编辑器资源。
 */
onUnmounted(() => {
    isUnmounted = true;
    if (editorInstance) {
        editorInstance.dispose();
        editorInstance = null;
    }
});
</script>
<style lang="scss" scoped>
.html-editor-container {
    display: flex;
    height: 100%;
    position: relative;
    --border: #383838;
    --text-light: #aaa;

    .left-panel,
    .right-panel {
        position: relative;
        height: 100%;
    }

    &.dragging {
        cursor: ew-resize;

        .left-panel,
        .right-panel {
            pointer-events: none;
        }
    }

    .left-panel {
        // border-right: 1px solid var(--border);

        .dragger {
            position: absolute;
            z-index: 3;
            top: 0;
            bottom: 0;
            right: -5px;
            width: 10px;
            cursor: ew-resize;
        }

        .editor {
            height: 100%;
            width: 100%;
            overflow: hidden;
            position: relative;
        }
    }

    .right-panel {
        border: 1px solid #ced4da;
        .preview-size {
            position: absolute;
            top: 0px;
            left: 0px;
            font-size: 12px;
            color: var(--text-light);
            z-index: 100;
            padding: 10px;
            background-color: #fff;
        }

        iframe {
            width: 100%;
            height: 100%;
        }
    }
}
</style>
