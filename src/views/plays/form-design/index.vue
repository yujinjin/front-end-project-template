<!--
 * @file index
 * @description PC端动态表单设计器
-->
<template>
    <div class="form-design">
        <div class="widgest-panel">
            <div v-for="item in dataList" :key="item.value">{{ item.name }}</div>
        </div>
        <div class="privew-panel"></div>
        <div class="edit-panel"></div>
    </div>
</template>
<script setup lang="ts">
/**
 * 动态表单设计器的演示字段列表。
 * 当前页面仅用于展示设计器布局，字段数据暂不连接真实表单配置；接入真实配置时应保留字段标识与展示名称的映射关系。
 */
const dataList = new Array(20).fill(0).map((_, index) => ({ name: "name" + index, value: index }));
</script>
<style lang="scss" scoped>
.tpl {
}
</style>
