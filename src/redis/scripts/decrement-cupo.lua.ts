
export const DECREMENT_CUPO_SCRIPT = `
  local cupos = tonumber(redis.call('HGET', KEYS[1], 'cuposDisponibles'))
  local cantidad = tonumber(ARGV[1])

  if cupos == nil then
    return -2  -- la key no existe
  end

  if cupos < cantidad then
    return -1  -- no hay suficientes cupos disponibles
  end

  redis.call('HSET', KEYS[1], 'cuposDisponibles', cupos - cantidad)
  return cupos - cantidad  -- cupos restantes después de restar
`;
