/**
 * @file Pinia store 注册入口
 * @description 创建应用唯一 Pinia 实例并集中导出各业务 store。
 */
import { createPinia } from "pinia";
import eventsStore from "./event";
import dataStore from "./data";
import storageStore from "./storage";

const store = createPinia();

export default store;

// 统一导出各 store，业务页面通过此入口获取实例，避免重复创建 Pinia 根实例。
export { eventsStore, storageStore, dataStore };
