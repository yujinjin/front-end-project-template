<template>
    <div class="table-column-copy">
        <span class="text">{{ value || "-" }}</span>
        <el-tooltip v-if="value" effect="dark" :content="copyTips">
            <div class="icon-box">
                <el-icon @click="copyTextHandle">
                    <DocumentCopy />
                </el-icon>
            </div>
        </el-tooltip>
    </div>
</template>
<script setup lang="ts">
import { DocumentCopy } from "@element-plus/icons-vue";
import { useClipboard } from "@vueuse/core";
import { ElMessage } from "element-plus";

const props = defineProps({
    value: {
        type: String,
        default: ""
    },
    copyTips: {
        type: String,
        default: "复制"
    }
});

const { copy, isSupported } = useClipboard({ legacy: true });

/**
 * 复制当前单元格文本，点击复制图标时触发。
 * @returns 无返回值；浏览器不支持或复制失败时展示错误提示，成功时展示成功提示。
 */
const copyTextHandle = async function () {
    if (!isSupported.value) {
        ElMessage.error("您的浏览器不支持 Clipboard API");
        return;
    }
    try {
        await copy(props.value!);
        ElMessage({
            message: "已复制.",
            type: "success"
        });
    } catch {
        ElMessage.error("复制失败，请手动复制");
    }
};
</script>
<style lang="scss" scoped>
.table-column-copy {
    width: 100%;
    display: flex;
    align-items: center;

    .text {
        flex: 1;
        display: -webkit-box;
        word-break: break-all;
        text-overflow: ellipsis;
        overflow: hidden;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 1;
    }

    .icon-box {
        padding: 2px;
        cursor: pointer;
        text-align: center;
        font-size: 16px;

        &:hover {
            color: #15c359;
        }
    }
}
</style>
