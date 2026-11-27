import pluginVue from 'eslint-plugin-vue'

export default [
  {
    ignores: ['dist/**', '.quasar/**', 'node_modules/**', 'fotos-propias/**']
  },
  ...pluginVue.configs['flat/recommended'],
  {
    files: ['**/*.{js,mjs,vue}'],
    rules: {
      'vue/multi-word-component-names': 'off',
      'no-undef': 'off',
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }]
    }
  }
]
