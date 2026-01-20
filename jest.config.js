/**
 * Jest Configuration for QuickPrompt
 */
module.exports = {
    testEnvironment: 'jsdom',
    roots: ['<rootDir>/tests'],
    testMatch: ['**/*.test.js'],
    moduleFileExtensions: ['js'],
    setupFilesAfterEnv: ['<rootDir>/tests/setup/jest.setup.js'],
    collectCoverageFrom: [
        'src/utils/**/*.js',
        '!src/utils/i18n.js' // Exclude i18n as it depends on chrome API
    ],
    coverageDirectory: 'coverage',
    coverageReporters: ['text', 'lcov'],
    verbose: true,
    // Transform ES modules using babel
    transform: {
        '^.+\\.js$': 'babel-jest'
    },
    // Mock static assets
    moduleNameMapper: {
        '\\.(css|less|scss|sass)$': '<rootDir>/tests/setup/styleMock.js'
    },
    // Handle ES modules
    transformIgnorePatterns: []
};
