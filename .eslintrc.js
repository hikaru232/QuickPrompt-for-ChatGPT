module.exports = {
    env: {
        browser: true,
        es2021: true,
        node: true,
        jest: true,
        webextensions: true
    },
    extends: [
        'eslint:recommended'
    ],
    parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module'
    },
    globals: {
        chrome: 'readonly'
    },
    rules: {
        // Possible Problems
        'no-console': 'warn',
        'no-debugger': 'error',
        'no-duplicate-imports': 'error',
        'no-unused-vars': ['warn', {
            argsIgnorePattern: '^_',
            varsIgnorePattern: '^_'
        }],

        // Suggestions
        'curly': ['error', 'all'],
        'eqeqeq': ['error', 'always'],
        'no-var': 'error',
        'prefer-const': 'error',
        'prefer-arrow-callback': 'error',

        // Layout & Formatting
        'indent': ['warn', 2, { 'SwitchCase': 1 }],
        'linebreak-style': 'off',  // Allow both LF and CRLF for cross-platform
        'quotes': ['error', 'single', { avoidEscape: true }],
        'semi': ['error', 'always'],
        'comma-dangle': ['error', 'only-multiline'],
        'no-trailing-spaces': 'error',
        'eol-last': ['error', 'always']
    },
    overrides: [
        {
            // Test files
            files: ['**/*.test.js', '**/*.spec.js', '**/tests/**/*.js'],
            rules: {
                'no-console': 'off'
            }
        },
        {
            // Config files (CommonJS)
            files: ['*.config.js', 'babel.config.js', 'jest.config.js', 'playwright.config.js', '.eslintrc.js'],
            parserOptions: {
                sourceType: 'script'
            }
        }
    ],
    ignorePatterns: [
        'node_modules/',
        'dist/',
        'coverage/',
        'playwright-report/'
    ]
};
