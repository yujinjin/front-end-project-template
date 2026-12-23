<template>
    <!-- 自定义插件，插槽 -->
    <slot v-if="slot"></slot>

    <!-- 标签内容 -->
    <div v-else-if="type === 'label'" class="cms-input-field_label-contents">{{ modelValue }}</div>

    <!-- input -->
    <el-input v-else-if="type === 'input'" v-bind="allProps" :model-value="modelValue" @update:model-value="changeValue" v-on="events" />

    <!-- 图片上传 -->
    <img-upload v-else-if="type === 'imgUpload'" v-bind="allProps" :model-value="modelValue" :upload-request="allProps.uploadRequest" @update:model-value="changeValue" />

    <!-- 富文本框 -->
    <web-editor v-else-if="type === 'webEditor'" v-bind="allProps" :model-value="modelValue" @update:model-value="changeValue" />

    <!-- select -->
    <el-select v-else-if="type === 'select'" v-bind="allProps" :model-value="modelValue" @update:model-value="changeValue" v-on="events">
        <el-option v-for="(item, index) in data" :key="(item[optionValueKey] || '') + '_' + index" :label="item[optionLabelKey]" :value="item[optionValueKey]" :disabled="item.disabled === true" />
    </el-select>

    <!-- check-select -->
    <check-select v-else-if="type === 'checkSelect'" v-bind="allProps" :model-value="modelValue" :data="data" @update:model-value="changeValue" v-on="events" />

    <!-- checkbox -->
    <el-checkbox-group v-else-if="type === 'checkbox'" v-bind="allProps" :model-value="modelValue" @update:model-value="changeValue" v-on="events">
        <el-checkbox v-for="(item, index) in data" :key="(item[optionValueKey] || '') + '_' + index" :value="item[optionValueKey]" :disabled="item.disabled === true">
            {{ item[optionLabelKey] }}
        </el-checkbox>
    </el-checkbox-group>

    <!-- radio -->
    <el-radio-group v-else-if="type === 'radio'" v-bind="allProps" :model-value="modelValue" @update:model-value="changeValue" v-on="events">
        <el-radio v-for="(item, index) in data" :key="(item[optionValueKey] || '') + '_' + index" :value="item[optionValueKey]" :disabled="item.disabled === true">
            {{ item[optionLabelKey] }}
        </el-radio>
    </el-radio-group>

    <!-- element 组件 -->
    <component :is="getElComponentName(type)" v-else-if="!!type" v-bind="allProps" :model-value="modelValue" @update:model-value="changeValue" v-on="events" />
</template>
<script setup>
import { computed, useAttrs } from "vue";
/* global defineOptions */
defineOptions({ name: "input-field" });
// 根据 type 选择具体控件，attrs 和 props.props 共同作为控件属性来源.
const props = defineProps({
    slot: { type: [String, Boolean], default: false },
    type: { type: String, default: "input" },
    modelValue: { type: [String, Number, Object, Boolean, Array], default: null },
    data: { type: Array, default: () => [] },
    optionValueKey: { type: String, default: "value" },
    optionLabelKey: { type: String, default: "label" },
    props: { type: Object, default: () => ({}) },
    events: { type: Object, default: () => ({}) }
});
const attrs = useAttrs();

const emits = defineEmits(["update:modelValue"]);

const allProps = computed(() => {
    return {
        ...attrs,
        ...(props.props || {})
    };
});

// 获取elment 组件名称
const getElComponentName = function (type) {
    return "el-" + type?.replace(/([A-Z])/g, "-$1").toLowerCase();
};

const changeValue = function (value) {
    emits("update:modelValue", value);
};
</script>
