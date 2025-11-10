import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../api/client'

type AppConfig = {
  workingStart: string
  workingEnd: string
  defaultDurationMinutes: number
}

const defaultConfig: AppConfig = {
  workingStart: '07:00',
  workingEnd: '22:00',
  defaultDurationMinutes: 90,
}

const ConfigContext = createContext<AppConfig>(defaultConfig)

export const ConfigProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [config, setConfig] = useState<AppConfig>(defaultConfig)

  useEffect(() => {
    api.get('/config')
      .then(({ data }) => setConfig({
        workingStart: data.workingStart || defaultConfig.workingStart,
        workingEnd: data.workingEnd || defaultConfig.workingEnd,
        defaultDurationMinutes: data.defaultDurationMinutes || defaultConfig.defaultDurationMinutes,
      }))
      .catch(() => setConfig(defaultConfig))
  }, [])

  const value = useMemo(() => config, [config])
  return <ConfigContext.Provider value={value}>{children}</ConfigContext.Provider>
}

export const useAppConfig = () => useContext(ConfigContext)

