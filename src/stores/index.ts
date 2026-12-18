/**
 * @file Pinia store 注册入口
 * @description 创建应用唯一 Pinia 实例并集中导出各业务 store。
 */
import { createPinia } from "pinia";
import eventsStore from "./event";
import dataStore from "./data";
import pageViewsStore from "./page-views";
import storageStore from "./storage";

const store = createPinia();

export default store;

// export function useStore(app) {
//     app.use(store);
// }

export { eventsStore, storageStore, dataStore, pageViewsStore };
