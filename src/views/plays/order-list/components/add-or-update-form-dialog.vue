<template>
    <dialog-form
        ref="dialogFormRef"
        :is-show="isShow"
        :buttons="buttons"
        :input-form-props="inputForm"
        :dialog-props="{ title: '新增订单数据', width: '800px' }"
        @close="emits('update:isShow', false)"
    >
        <template #remark="{ formValue }">
            <web-editor v-model="formValue.remark">
                <el-tooltip content="全屏源码编辑">
                    <i class="svg-icon full-screen-icon" @click.stop.prevent="toggleHtmlEditorDialogShowStatus(true)">
                        <icon-full-screen />
                    </i>
                </el-tooltip>
            </web-editor>
        </template>
    </dialog-form>
    <html-editor-dialog v-if="isShowHtmlEditorDialog" v-model="htmlEditorValue" @close="toggleHtmlEditorDialogShowStatus(false)" />
</template>
<script setup lang="ts">
import { type DialogFormRef, type InputFormProps, type DialogFormButton } from "@yujinjin/cms-components";
import { ref, reactive } from "vue";
import { ElMessage } from "element-plus";
import demoAPI from "@api/demo";
import htmlEditorDialog from "@views/components/html-editor-dialog.vue";
import { IconFullScreen } from "@/components/icon-svg";

defineProps({
    // 是否显示弹窗
    isShow: {
        type: Boolean,
        default: false
    }
});

const emits = defineEmits(["update:isShow", "refresh"]);

const dialogFormRef = ref<DialogFormRef>();

// 是否显示HTML编辑器弹窗
const isShowHtmlEditorDialog = ref(false);

// html编辑器值
const htmlEditorValue = ref("");

// 输入表单信息
const inputForm = reactive<InputFormProps>({
    columns: 2,
    fields: [
        {
            name: "orderNo",
            label: "订单号",
            rules: [{ required: true, message: "请填写订单号" }]
        },
        {
            name: "receiveMan",
            label: "收货人",
            rules: [{ required: true, message: "请填写收货人" }]
        },
        {
            name: "price",
            label: "价格"
        },
        {
            name: "receiveManTel",
            label: "收货人手机号"
        },
        {
            name: "sendMan",
            label: "购买人"
        },
        {
            name: "fromAbroad",
            label: "是否跨境",
            type: "select",
            data: [
                { label: "是", value: true },
                { label: "否", value: false }
            ]
        },
        {
            name: "tags",
            label: "标签",
            props: {
                placeholder: "标签，多个用'|'分割"
            }
        },
        {
            name: "sex",
            label: "性别",
            type: "radio",
            data: [
                { label: "男", value: 1 },
                { label: "女", value: 2 }
            ]
        },
        {
            name: "activeStatus",
            label: "状态",
            type: "select",
            data: [
                { label: "激活", value: true },
                { label: "冻结", value: false }
            ]
        },
        {
            name: "imgs",
            label: "图片",
            type: "imgUpload",
            span: 24,
            props: {
                uploadProps: {
                    multiple: true
                },
                /**
                 * 示例图片上传请求占位方法。
                 * @returns 返回空字符串；当前示例不执行真实上传，也不修改表单状态。
                 */
                uploadRequest: () => ""
            }
        },
        {
            name: "remark",
            label: "备注",
            slot: "remark",
            span: 24
            // type: "webEditor"
        }
    ]
});

// 底部按钮列表
const buttons = ref<DialogFormButton[]>([
    {
        contents: "取消"
    },
    {
        contents: "保存",
        type: "primary",
        /**
         * 提交新增订单表单，点击底部“保存”按钮时触发。
         * @param inputFormValue 当前弹窗表单值。
         * @returns 无返回值；会先校验表单，再调用新增接口，成功后关闭弹窗并通知父组件刷新。
         */
        click: async function (inputFormValue) {
            // 先复用弹窗表单的统一校验，校验失败时中断后续接口调用，避免提交无效订单。
            await dialogFormRef.value?.validate();
            // 新增接口成功后再关闭弹窗并通知列表刷新，保证页面不会展示未保存的数据。
            await demoAPI.addOrder(inputFormValue!);
            ElMessage.success("操作成功");
            emits("update:isShow", false);
            emits("refresh");
        }
    }
]);

/**
 * 切换 HTML 编辑器弹窗显示状态，点击全屏编辑图标或编辑器弹窗关闭时触发。
 * @param isShow 是否显示 HTML 编辑器弹窗；true 时读取表单备注，false 时回写编辑后的备注。
 * @returns 无返回值；会同步备注字段与 HTML 编辑器临时值，并更新弹窗显示状态。
 */
const toggleHtmlEditorDialogShowStatus = function (isShow: boolean) {
    if (isShow) {
        htmlEditorValue.value = dialogFormRef.value?.getInputValue()?.remark;
    } else {
        dialogFormRef.value?.setInputPropertyValue("remark", htmlEditorValue.value);
    }
    isShowHtmlEditorDialog.value = isShow;
};
</script>
<style lang="scss" scoped>
.full-screen-icon {
    position: absolute;
    bottom: 1px;
    right: 1px;
    z-index: 99;
    cursor: pointer;
    font-size: 16px;
    line-height: 16px;
    height: 16px;
    width: 16px;
    color: #999;

    &:hover {
        color: var(--el-color-primary);
    }
}
</style>
