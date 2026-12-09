package dev.voxel;

import org.teavm.jso.JSBody;
import org.teavm.jso.JSExport;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.Set;

public final class Game {
    private static final int CHUNK_SIZE = 16;
    private static int loadRadius = 2;
    private static final double STEP_HEIGHT = 1.0;
    private static final double PLAYER_RADIUS = 0.28;
    private static final double PLAYER_HEIGHT = 1.8;
    private static final double EYE_HEIGHT = 1.65;
    private static final byte AIR = 0;
    private static final byte GRASS = 1;
    private static final byte DIRT = 2;
    private static final byte STONE = 3;
    private static final byte WOOD = 4;
    private static final byte SAND = 5;
    private static final byte LEAVES = 6;
    private static final byte IRON_ORE = 7;
    private static final byte COPPER_ORE = 8;
    private static final byte COAL_ORE = 9;
    private static final byte CRAFTING_TABLE = 10;
    private static final byte PLANKS = 11;
    private static final byte COBBLESTONE = 12;
    private static final byte BRICKS = 13;
    private static final byte GLASS = 14;
    private static final byte GRAVEL = 15;
    private static final byte CRYSTAL = 16;
    private static final byte TIN_ORE = 17;
    private static final byte LEAD_ORE = 18;
    private static final byte URANIUM_ORE = 19;
    private static final byte TORCH_BLOCK = 24;
    private static final byte LANTERN_BLOCK = 25;
    private static final int STICK_SLOT = 26;
    private static final int MEDKIT_SLOT = 20;
    private static int worldWidth = 128;
    private static int worldHeight = 64;
    private static int worldDepth = 128;
    private static final Map<Integer, Chunk> chunks = new HashMap<>();
    private static final Map<Long, Byte> editedBlocks = new HashMap<>();
    private static final Map<Integer, Pickup> pickups = new HashMap<>();
    private static final Map<Integer, Drop> drops = new HashMap<>();
    private static final List<FallingStack> fallingStacks = new ArrayList<>();
    private static final Set<Integer> collectedPickups = new HashSet<>();
    private static int nextFallingId = 1;
    private static int lastSpawnPoint = -1;
    private static Drop latestDrop;
    private static final int FOOD_SLOT = 21;
    private static final int WATER_SLOT = 22;
    private static final int GRENADE_SLOT = 23;
    private static final int[] inventory = new int[27];
    private static final int[] resources = new int[6];
    private static final boolean[] crafted = new boolean[34];
    private static final boolean[] discoveredRecipes = new boolean[34];
    private static final int[] equipmentDurability = new int[34];
    private static int selectedPickaxe;
    private static int selectedArmor;
    private static final StringBuilder editHistory = new StringBuilder("[");
    private static boolean firstEdit = true;
    private static boolean initialized;
    private static boolean creativeMode;
    private static int chunkRevision;

    private static double x = 64;
    private static double z = 64;
    private static double y;
    private static double yaw;
    private static double verticalVelocity;
    private static boolean grounded = true;
    private static boolean jumpWasDown;
    private static boolean vehicleActive;
    private static int gasoline = 0;
    private static double vehicleFuelClock;
    private static double fallStartFeet;
    private static double opponentX = -100;
    private static double opponentY;
    private static double opponentZ = -100;
    private static int health = 100;
    private static int hunger = 100;
    private static int thirst = 100;
    private static double hungerClock;
    private static double thirstClock;
    private static double starvationClock;

    private Game() { }

    static {
        discoveredRecipes[1] = true;
    }

    private static void updateRecipeDiscovery() {
        boolean wood = inventory[WOOD] > 0 || inventory[PLANKS] > 0;
        boolean stone = inventory[STONE] > 0 || inventory[COBBLESTONE] > 0;
        boolean iron = resources[0] > 0;
        boolean copper = resources[1] > 0;
        boolean coal = resources[2] > 0;
        boolean uranium = resources[5] > 0;
        for (int recipe = 1; recipe < discoveredRecipes.length; recipe++) {
            if (crafted[recipe]) discoveredRecipes[recipe] = true;
        }
        if (wood) {
            discoveredRecipes[8] = true;
            discoveredRecipes[32] = true;
            discoveredRecipes[14] = true;
            discoveredRecipes[19] = true;
            discoveredRecipes[21] = true;
            discoveredRecipes[23] = true;
            discoveredRecipes[26] = true;
        }
        if (stone) {
            discoveredRecipes[9] = true;
            discoveredRecipes[10] = true;
            discoveredRecipes[15] = true;
            discoveredRecipes[20] = true;
            discoveredRecipes[22] = true;
            discoveredRecipes[24] = true;
            discoveredRecipes[27] = true;
        }
        if (iron) {
            discoveredRecipes[2] = true;
            discoveredRecipes[3] = true;
            discoveredRecipes[4] = true;
            discoveredRecipes[25] = true;
            discoveredRecipes[28] = true;
            discoveredRecipes[30] = true;
        }
        if (copper) {
            discoveredRecipes[5] = true;
            discoveredRecipes[6] = true;
            discoveredRecipes[7] = true;
            discoveredRecipes[12] = true;
            discoveredRecipes[13] = true;
            discoveredRecipes[16] = true;
            discoveredRecipes[17] = true;
            discoveredRecipes[18] = true;
            discoveredRecipes[29] = true;
        }
        if (coal) { discoveredRecipes[10] = true; discoveredRecipes[11] = true; }
        if (inventory[WOOD] > 0 || inventory[PLANKS] > 0) discoveredRecipes[32] = true;
        if (coal && inventory[STICK_SLOT] > 0) discoveredRecipes[33] = true;
        if (inventory[SAND] > 0) discoveredRecipes[11] = true;
        if (uranium) discoveredRecipes[31] = true;
    }

    @JSExport
    public static boolean voxelRecipeDiscovered(int recipe) {
        if (recipe < 1 || recipe > 33) return false;
        updateRecipeDiscovery();
        return discoveredRecipes[recipe];
    }

    @JSExport
    public static void voxelConfigureWorld(int width, int height, int depth) {
        if (initialized) return;
        if ((width != 128 && width != 256 && width != 512)
                || (depth != 128 && depth != 256 && depth != 512)
                || (height != 64 && height != 128 && height != 512)) return;
        worldWidth = width;
        worldHeight = height;
        worldDepth = depth;
    }

    public static void main(String[] args) {
        initialized = true;
        chooseSpawn(false);
        startClient();
    }

    private static void chooseSpawn(boolean avoidPrevious) {
        int[][] points = {
            {18, 18}, {50, 18}, {82, 18}, {18, 50}, {50, 50},
            {82, 50}, {18, 82}, {50, 82}, {82, 82}
        };
        int start = (int) (Math.random() * points.length);
        for (int attempt = 0; attempt < points.length; attempt++) {
            int index = (start + attempt) % points.length;
            if (avoidPrevious && points.length > 1 && index == lastSpawnPoint) continue;
            x = Math.max(3, Math.min(worldWidth - 4, worldWidth * points[index][0] / 100.0));
            z = Math.max(3, Math.min(worldDepth - 4, worldDepth * points[index][1] / 100.0));
            updateLoadedChunks();
            int surface = terrainHeight((int) x, (int) z);
            if (getBlock((int) x, surface + 1, (int) z) == AIR
                    && getBlock((int) x, surface + 2, (int) z) == AIR) {
                y = surface + 1.0 + EYE_HEIGHT;
                lastSpawnPoint = index;
                verticalVelocity = 0;
                grounded = true;
                return;
            }
        }
        x = worldWidth / 2.0;
        z = worldDepth / 2.0;
        updateLoadedChunks();
        y = terrainHeight((int) x, (int) z) + 1.0 + EYE_HEIGHT;
    }

    private static void generateChunk(int chunkX, int chunkZ) {
        Chunk chunk = new Chunk(worldHeight);
        chunks.put(chunkKey(chunkX, chunkZ), chunk);
        int startX = chunkX * CHUNK_SIZE;
        int startZ = chunkZ * CHUNK_SIZE;
        int endX = Math.min(worldWidth, startX + CHUNK_SIZE);
        int endZ = Math.min(worldDepth, startZ + CHUNK_SIZE);

        for (int bx = startX; bx < endX; bx++) {
            for (int bz = startZ; bz < endZ; bz++) {
                int top = terrainHeight(bx, bz);
                boolean beach = top <= 5 || noise(bx / 32.0, bz / 32.0, 4103) < -0.48;
                for (int by = 0; by <= top; by++) {
                    boolean cave = by > 4 && by < top - 1
                            && Math.abs(noise3(bx / 22.0, by / 13.0, bz / 22.0, 5121)) < 0.105
                            && noise3(bx / 43.0, by / 27.0, bz / 43.0, 5122) > -0.42;
                    byte material = cave ? AIR : by == top
                            ? (randomValue(bx, bz, 8877) > 0.94 ? GRAVEL : (beach ? SAND : GRASS))
                            : (by >= top - 3 ? (beach ? SAND : DIRT) : STONE);
                    if (material == STONE) {
                        double ore = (randomValue(bx, bz + by * 997, 9001) + 1) * 0.5;
                        if (by < worldHeight / 5 && ore > 0.9992) material = CRYSTAL;
                        else if (by < worldHeight / 3 && ore > 0.995) material = URANIUM_ORE;
                        else if (ore > 0.986) material = LEAD_ORE;
                        else if (ore > 0.974) material = TIN_ORE;
                        else if (ore > 0.963) material = COPPER_ORE;
                        else if (ore > 0.949) material = IRON_ORE;
                        else if (ore > 0.925) material = COAL_ORE;
                    }
                    chunk.set(bx - startX, by, bz - startZ, material, false);
                }
            }
        }

        for (int bx = Math.max(3, startX - 2); bx < Math.min(worldWidth - 3, endX + 2); bx++) {
            for (int bz = Math.max(3, startZ - 2); bz < Math.min(worldDepth - 3, endZ + 2); bz++) {
                if (Math.abs(bx - x) < 5 && Math.abs(bz - z) < 5) continue;
                if (noise(bx / 32.0, bz / 32.0, 4103) < -0.2
                        || randomValue(bx, bz, 8181) < 0.975) continue;
                int trunk = terrainHeight(bx, bz) + 1;
                int treeHeight = 3 + (int) Math.floor((randomValue(bx, bz, 771) + 1.0) * 2.0);
                treeHeight = Math.max(3, Math.min(6, treeHeight));
                for (int by = trunk; by < trunk + treeHeight; by++) {
                    setChunkTreeBlock(chunk, startX, startZ, bx, by, bz, WOOD);
                }
                int crownTop = trunk + treeHeight - 1;
                for (int layer = 0; layer < 3; layer++) {
                    int leafY = crownTop - layer;
                    int radius = layer == 2 ? 1 : 2;
                    for (int ox = -radius; ox <= radius; ox++) {
                        for (int oz = -radius; oz <= radius; oz++) {
                            if (Math.abs(ox) + Math.abs(oz) > radius * 2 - 1) continue;
                            setChunkTreeBlock(chunk, startX, startZ, bx + ox, leafY, bz + oz, LEAVES);
                        }
                    }
                }
                setChunkTreeBlock(chunk, startX, startZ, bx, crownTop + 1, bz, LEAVES);
            }
        }

        generateCityInChunk(chunk, startX, startZ, endX, endZ);

        for (Map.Entry<Long, Byte> edit : editedBlocks.entrySet()) {
            int bx = (int) (edit.getKey() >> 20);
            int by = (int) ((edit.getKey() >> 10) & 1023);
            int bz = (int) (edit.getKey() & 1023);
            if (bx >= startX && bx < endX && bz >= startZ && bz < endZ) {
                chunk.set(bx - startX, by, bz - startZ, edit.getValue(), false);
            }
        }

        int pickupX = startX + CHUNK_SIZE / 2;
        int pickupZ = startZ + CHUNK_SIZE / 2;
        int pickupId = pickupX * worldDepth + pickupZ;
        if (pickupX < worldWidth && pickupZ < worldDepth && !collectedPickups.contains(pickupId)
                && randomValue(chunkX, chunkZ, 3033) > 0.58
                && (Math.abs(pickupX - x) > 12 || Math.abs(pickupZ - z) > 12)) {
            boolean medkit = randomValue(chunkX, chunkZ, 7717) > 0.68;
            int weapon = medkit ? 6 : Math.abs((int) (randomValue(chunkX, chunkZ, 4343) * 1000)) % 5 + 1;
            int amount = medkit ? 1 : weapon == 1 ? 12 : weapon == 2 ? 30 : weapon == 3 ? 6
                : weapon == 4 ? 24 : 5;
            pickups.put(pickupId, new Pickup(pickupId, pickupX + 0.5,
                    terrainHeight(pickupX, pickupZ) + 1.0, pickupZ + 0.5, weapon, amount));
        }
        chunkRevision++;
    }

    private static void generateCityInChunk(Chunk chunk, int startX, int startZ, int endX, int endZ) {
        int cityMinX = worldWidth / 2 - 54;
        int cityMinZ = worldDepth / 2 - 54;
        for (int bx = Math.max(startX, cityMinX); bx < Math.min(endX, cityMinX + 108); bx++) {
            for (int bz = Math.max(startZ, cityMinZ); bz < Math.min(endZ, cityMinZ + 108); bz++) {
                int relX = bx - cityMinX;
                int relZ = bz - cityMinZ;
                int cellX = relX / 18;
                int cellZ = relZ / 18;
                int localX = relX % 18;
                int localZ = relZ % 18;
                int cellSeed = cellX * 37 + cellZ * 71 + 19;
                if ((cellSeed & 7) != 3 || localX < 4 || localX > 13 || localZ < 4 || localZ > 13) continue;
                int centerX = cityMinX + cellX * 18 + 9;
                int centerZ = cityMinZ + cellZ * 18 + 9;
                int baseY = terrainHeight(centerX, centerZ) + 1;
                int height = 3 + Math.abs(cellSeed * 13) % 4;
                boolean edge = localX == 4 || localX == 13 || localZ == 4 || localZ == 13;
                boolean insideFootprint = localX >= 4 && localX <= 13 && localZ >= 4 && localZ <= 13;
                if (!insideFootprint) continue;
                int variation = Math.abs(cellSeed + bx * 11 + bz * 7);
                byte wall = (cellSeed & 1) == 0 ? BRICKS : COBBLESTONE;
                if (localX == 8 && localZ == 8 && cellSeed % 5 != 0) {
                    int pickupId = worldWidth * worldDepth + cellX * 16 + cellZ;
                    if (!collectedPickups.contains(pickupId) && !pickups.containsKey(pickupId)) {
                        int lootRoll = Math.abs(cellSeed * 17 + cellX * 13 + cellZ * 31) % 10;
                        int weapon = lootRoll < 2 ? 13 : lootRoll == 2 ? 6 : lootRoll == 3 ? 7
                                : 8 + (Math.abs(cellSeed * 13) % 5);
                        int condition = 40 + Math.abs(cellSeed * 29 + cellX * 19) % 61;
                        int amount = weapon == 6 || weapon == 7 || weapon == 13 ? 1 : condition;
                        pickups.put(pickupId, new Pickup(pickupId, centerX + 0.5,
                                baseY + 1.15, centerZ + 0.5, weapon, amount));
                    }
                }
                if (!edge) {
                    if (baseY < worldHeight - 1) chunk.set(bx - startX, baseY, bz - startZ, PLANKS, false);
                    continue;
                }
                for (int by = baseY; by <= Math.min(worldHeight - 1, baseY + height); by++) {
                    boolean floor = by == baseY;
                    boolean top = by == baseY + height;
                    boolean wallLayer = edge && !top && !floor;
                    boolean windowGap = wallLayer && by >= baseY + 2 &&
                        ((localX == 4 || localX == 13) ? (localZ == 7 || localZ == 10)
                            : (localX == 7 || localX == 10));
                    boolean brokenPatch = wallLayer && by == baseY + 1 && variation % 19 == 0;
                    if (windowGap || brokenPatch || (!floor && !top && !wallLayer)) continue;
                    byte material = floor ? PLANKS : top ? (cellSeed % 3 == 0 ? WOOD : BRICKS) : wall;
                    chunk.set(bx - startX, by, bz - startZ, material, false);
                }
            }
        }
    }

    private static int terrainHeight(int bx, int bz) {
        double hills = noise(bx / 54.0, bz / 54.0, 101)
                * 4.0 + noise(bx / 22.0, bz / 22.0, 202)
                * 7.0 + noise(bx / 8.0, bz / 8.0, 303) * 2.5;
        int base = Math.max(6, Math.min(42, worldHeight / 4));
        return Math.max(2, Math.min(worldHeight - 5, base + (int) Math.round(hills)));
    }

    private static double noise(double x, double z, int salt) {
        int x0 = (int) Math.floor(x);
        int z0 = (int) Math.floor(z);
        double tx = smooth(x - x0);
        double tz = smooth(z - z0);
        double a = randomValue(x0, z0, salt);
        double b = randomValue(x0 + 1, z0, salt);
        double c = randomValue(x0, z0 + 1, salt);
        double d = randomValue(x0 + 1, z0 + 1, salt);
        return lerp(lerp(a, b, tx), lerp(c, d, tx), tz);
    }

    private static double noise3(double x, double y, double z, int salt) {
        int x0 = (int) Math.floor(x), y0 = (int) Math.floor(y), z0 = (int) Math.floor(z);
        double tx = smooth(x - x0), ty = smooth(y - y0), tz = smooth(z - z0);
        double c000 = randomValue3(x0, y0, z0, salt);
        double c100 = randomValue3(x0 + 1, y0, z0, salt);
        double c010 = randomValue3(x0, y0 + 1, z0, salt);
        double c110 = randomValue3(x0 + 1, y0 + 1, z0, salt);
        double c001 = randomValue3(x0, y0, z0 + 1, salt);
        double c101 = randomValue3(x0 + 1, y0, z0 + 1, salt);
        double c011 = randomValue3(x0, y0 + 1, z0 + 1, salt);
        double c111 = randomValue3(x0 + 1, y0 + 1, z0 + 1, salt);
        double low = lerp(lerp(lerp(c000, c100, tx), lerp(c010, c110, tx), ty),
                lerp(lerp(c001, c101, tx), lerp(c011, c111, tx), ty), tz);
        return low;
    }

    private static double randomValue3(int x, int y, int z, int salt) {
        long value = (long) x * 374761393L + (long) y * 668265263L
                + (long) z * 2246822519L + (long) salt * 1442695040888963407L;
        value = (value ^ (value >>> 13)) * 1274126177L;
        value ^= value >>> 16;
        return (value & 0x7fffffffL) / 1073741823.5 - 1.0;
    }

    private static double randomValue(int x, int z, int salt) {
        long value = (long) x * 374761393L + (long) z * 668265263L + (long) salt * 1442695040888963407L;
        value = (value ^ (value >>> 13)) * 1274126177L;
        value ^= value >>> 16;
        return (value & 0x7fffffffL) / 1073741823.5 - 1.0;
    }

    private static double smooth(double value) {
        return value * value * (3 - 2 * value);
    }

    private static double lerp(double a, double b, double amount) {
        return a + (b - a) * amount;
    }

    private static int chunkKey(int chunkX, int chunkZ) {
        return chunkX * 1024 + chunkZ;
    }

    private static void setChunkTreeBlock(Chunk chunk, int startX, int startZ,
            int bx, int by, int bz, byte block) {
        if (bx < startX || bx >= startX + CHUNK_SIZE || bz < startZ || bz >= startZ + CHUNK_SIZE
                || by < 0 || by >= worldHeight || bx >= worldWidth || bz >= worldDepth) return;
        chunk.set(bx - startX, by, bz - startZ, block, true);
    }

    private static void updateLoadedChunks() {
        int centerX = (int) x / CHUNK_SIZE;
        int centerZ = (int) z / CHUNK_SIZE;
        for (int cx = Math.max(0, centerX - loadRadius);
                cx <= Math.min((worldWidth - 1) / CHUNK_SIZE, centerX + loadRadius); cx++) {
            for (int cz = Math.max(0, centerZ - loadRadius);
                    cz <= Math.min((worldDepth - 1) / CHUNK_SIZE, centerZ + loadRadius); cz++) {
                if (!chunks.containsKey(chunkKey(cx, cz))) generateChunk(cx, cz);
            }
        }
        Iterator<Map.Entry<Integer, Chunk>> iterator = chunks.entrySet().iterator();
        while (iterator.hasNext()) {
            int key = iterator.next().getKey();
            int cx = key / 1024;
            int cz = key % 1024;
            if (Math.abs(cx - centerX) > loadRadius || Math.abs(cz - centerZ) > loadRadius) {
                iterator.remove();
                Iterator<Map.Entry<Integer, Pickup>> pickupIterator = pickups.entrySet().iterator();
                while (pickupIterator.hasNext()) {
                    int id = pickupIterator.next().getKey();
                    int pickupChunkX = (id / worldDepth) / CHUNK_SIZE;
                    int pickupChunkZ = (id % worldDepth) / CHUNK_SIZE;
                    if (pickupChunkX == cx && pickupChunkZ == cz) pickupIterator.remove();
                }
                chunkRevision++;
            }
        }
    }

    private static int groundAt(int bx, int bz, double maxFeetY) {
        if (bx < 0 || bz < 0 || bx >= worldWidth || bz >= worldDepth) return 1;
        int highestReachableBlock = Math.min(worldHeight - 1,
            (int) Math.floor(maxFeetY + 0.001) - 1);
        for (int by = highestReachableBlock; by >= 0; by--) {
            byte block = getBlock(bx, by, bz);
            if (block != AIR) return by + 1;
        }
        return 1;
    }

    private static double groundAtPlayer(double px, double pz, double maxFeetY) {
        int minX = (int) Math.floor(px - PLAYER_RADIUS + 0.001);
        int maxX = (int) Math.floor(px + PLAYER_RADIUS - 0.001);
        int minZ = (int) Math.floor(pz - PLAYER_RADIUS + 0.001);
        int maxZ = (int) Math.floor(pz + PLAYER_RADIUS - 0.001);
        double support = 1;
        for (int bx = minX; bx <= maxX; bx++) {
            for (int bz = minZ; bz <= maxZ; bz++) {
                support = Math.max(support, groundAt(bx, bz, maxFeetY));
            }
        }
        return support;
    }

    private static int firstSolidBlock(double px, double feetY, double pz) {
        int minX = (int) Math.floor(px - PLAYER_RADIUS + 0.001);
        int maxX = (int) Math.floor(px + PLAYER_RADIUS - 0.001);
        int minZ = (int) Math.floor(pz - PLAYER_RADIUS + 0.001);
        int maxZ = (int) Math.floor(pz + PLAYER_RADIUS - 0.001);
        int minY = Math.max(0, (int) Math.floor(feetY + 0.001));
        int maxY = Math.min(worldHeight - 1,
                (int) Math.floor(feetY + PLAYER_HEIGHT - 0.001));
        for (int by = minY; by <= maxY; by++) {
            for (int bx = minX; bx <= maxX; bx++) {
                for (int bz = minZ; bz <= maxZ; bz++) {
                    if (getBlock(bx, by, bz) != AIR) return by;
                }
            }
        }
        return -1;
    }

    private static boolean inside(int bx, int by, int bz) {
        return bx >= 0 && by >= 0 && bz >= 0
                && bx < worldWidth && by < worldHeight && bz < worldDepth;
    }

    private static boolean isTransparentBlock(byte block) {
        return block == LEAVES || block == GLASS;
    }

    private static boolean isVisibleBlock(int bx, int by, int bz, byte block) {
        if (isTransparentBlock(block)) return true;
        byte neighbor = getBlock(bx - 1, by, bz);
        if (neighbor == AIR || isTransparentBlock(neighbor)) return true;
        neighbor = getBlock(bx + 1, by, bz);
        if (neighbor == AIR || isTransparentBlock(neighbor)) return true;
        neighbor = getBlock(bx, by - 1, bz);
        if (neighbor == AIR || isTransparentBlock(neighbor)) return true;
        neighbor = getBlock(bx, by + 1, bz);
        if (neighbor == AIR || isTransparentBlock(neighbor)) return true;
        neighbor = getBlock(bx, by, bz - 1);
        if (neighbor == AIR || isTransparentBlock(neighbor)) return true;
        neighbor = getBlock(bx, by, bz + 1);
        return neighbor == AIR || isTransparentBlock(neighbor);
    }

    private static long blockKey(int bx, int by, int bz) {
        return ((long) bx << 20) | ((long) by << 10) | bz;
    }

    private static byte getBlock(int bx, int by, int bz) {
        if (!inside(bx, by, bz)) return AIR;
        Chunk chunk = chunks.get(chunkKey(bx / CHUNK_SIZE, bz / CHUNK_SIZE));
        return chunk == null ? AIR : chunk.get(bx % CHUNK_SIZE, by, bz % CHUNK_SIZE);
    }

    private static void setBlock(int bx, int by, int bz, byte block, boolean tree) {
        if (!inside(bx, by, bz)) return;
        Chunk chunk = chunks.get(chunkKey(bx / CHUNK_SIZE, bz / CHUNK_SIZE));
        if (chunk != null) chunk.set(bx % CHUNK_SIZE, by, bz % CHUNK_SIZE, block, tree);
    }

    private static boolean intersectsSolidBlock(double px, double feetY, double pz) {
        int minX = (int) Math.floor(px - PLAYER_RADIUS + 0.001);
        int maxX = (int) Math.floor(px + PLAYER_RADIUS - 0.001);
        int minZ = (int) Math.floor(pz - PLAYER_RADIUS + 0.001);
        int maxZ = (int) Math.floor(pz + PLAYER_RADIUS - 0.001);
        int minY = Math.max(0, (int) Math.floor(feetY + 0.001));
        int maxY = Math.min(worldHeight - 1,
                (int) Math.floor(feetY + PLAYER_HEIGHT - 0.001));
        for (int bx = minX; bx <= maxX; bx++) {
            for (int bz = minZ; bz <= maxZ; bz++) {
                for (int by = minY; by <= maxY; by++) {
                    if (getBlock(bx, by, bz) != AIR) return true;
                }
            }
        }
        return false;
    }

    private static double stepUpFeet(double px, double pz, double feetY) {
        double candidate = groundAtPlayer(px, pz, feetY + STEP_HEIGHT);
        double rise = candidate - feetY;
        if (rise <= 0.001 || rise > STEP_HEIGHT + 0.001
                || intersectsSolidBlock(px, candidate, pz)) return feetY;
        return candidate;
    }

    private static final class Chunk {
        private final byte[] blocks;
        private final boolean[] treeBlocks;

        private Chunk(int height) {
            blocks = new byte[CHUNK_SIZE * height * CHUNK_SIZE];
            treeBlocks = new boolean[blocks.length];
        }

        private int index(int bx, int by, int bz) {
            return (bx * worldHeight + by) * CHUNK_SIZE + bz;
        }

        private byte get(int bx, int by, int bz) {
            return blocks[index(bx, by, bz)];
        }

        private boolean isTree(int bx, int by, int bz) {
            return treeBlocks[index(bx, by, bz)];
        }

        private void set(int bx, int by, int bz, byte block, boolean tree) {
            int index = index(bx, by, bz);
            blocks[index] = block;
            treeBlocks[index] = tree;
        }
    }

    private static final class Pickup {
        private final int id;
        private final double x;
        private final double y;
        private final double z;
        private final int weapon;
        private final int amount;

        private Pickup(int id, double x, double y, double z, int weapon, int amount) {
            this.id = id;
            this.x = x;
            this.y = y;
            this.z = z;
            this.weapon = weapon;
            this.amount = amount;
        }
    }

    private static final class Drop {
        private final int id;
        private final double x;
        private double y;
        private final double z;
        private double velocityY;
        private final int type;
        private final int amount;

        private Drop(int id, double x, double y, double z, int type, int amount) {
            this.id = id;
            this.x = x;
            this.y = y;
            this.z = z;
            this.type = type;
            this.amount = amount;
        }
    }

    private static final class FallingStack {
        private final int id;
        private final int x;
        private final int z;
        private final byte[] blocks;
        private double bottomY;
        private double velocityY;

        private FallingStack(int id, int x, int z, int bottomY, byte[] blocks) {
            this.id = id;
            this.x = x;
            this.z = z;
            this.bottomY = bottomY;
            this.blocks = blocks;
        }
    }

    private static void startFallingColumn(int bx, int brokenY, int bz) {
        int top = brokenY + 1;
        while (top < worldHeight && getBlock(bx, top, bz) != AIR) top++;
        if (top <= brokenY + 1) return;
        byte[] falling = new byte[top - brokenY - 1];
        for (int y = brokenY + 1; y < top; y++) {
            byte block = getBlock(bx, y, bz);
            falling[y - brokenY - 1] = block;
            setBlock(bx, y, bz, AIR, false);
            editedBlocks.put(blockKey(bx, y, bz), AIR);
        }
        fallingStacks.add(new FallingStack(nextFallingId++, bx, bz, brokenY + 1, falling));
        chunkRevision++;
    }

    private static void updateFallingStacks(double dt) {
        Iterator<FallingStack> iterator = fallingStacks.iterator();
        while (iterator.hasNext()) {
            FallingStack stack = iterator.next();
            stack.velocityY -= 26.0 * dt;
            double nextY = stack.bottomY + stack.velocityY * dt;
            int supportY = -1;
            for (int by = Math.min(worldHeight - 1, (int) Math.floor(stack.bottomY) - 1); by >= 0; by--) {
                if (getBlock(stack.x, by, stack.z) != AIR) {
                    supportY = by;
                    break;
                }
            }
            for (FallingStack other : fallingStacks) {
                if (other == stack || other.x != stack.x || other.z != stack.z || other.bottomY >= stack.bottomY) continue;
                int otherTop = (int) Math.floor(other.bottomY + other.blocks.length - 0.001);
                if (otherTop >= supportY) supportY = otherTop;
            }
            double landingY = supportY + 1.0;
            if (nextY <= landingY) {
                stack.bottomY = landingY;
                for (int index = 0; index < stack.blocks.length; index++) {
                    int targetY = (int) landingY + index;
                    if (!inside(stack.x, targetY, stack.z)) continue;
                    setBlock(stack.x, targetY, stack.z, stack.blocks[index], false);
                    editedBlocks.put(blockKey(stack.x, targetY, stack.z), stack.blocks[index]);
                }
                iterator.remove();
                chunkRevision++;
            } else {
                stack.bottomY = nextY;
            }
        }
    }

    private static void updateDropPhysics(double dt) {
        for (Drop drop : drops.values()) {
            int bx = (int) Math.floor(drop.x);
            int bz = (int) Math.floor(drop.z);
            int supportY = -1;
            for (int by = Math.min(worldHeight - 1, (int) Math.floor(drop.y) - 1); by >= 0; by--) {
                if (getBlock(bx, by, bz) != AIR) {
                    supportY = by;
                    break;
                }
            }
            double restingY = Math.max(0.28, supportY + 1.28);
            if (drop.y <= restingY && drop.velocityY <= 0) {
                drop.y = restingY;
                drop.velocityY = 0;
                continue;
            }
            drop.velocityY -= 24.0 * dt;
            double nextY = drop.y + drop.velocityY * dt;
            if (nextY <= restingY) {
                drop.y = restingY;
                drop.velocityY = 0;
            } else {
                drop.y = nextY;
            }
        }
    }

    private static Drop createDrop(int bx, int by, int bz, int type, int amount) {
        int id = (int) (Math.random() * Integer.MAX_VALUE);
        while (drops.containsKey(id)) id = (int) (Math.random() * Integer.MAX_VALUE);
        Drop drop = new Drop(id, bx + 0.5, by + 1.25, bz + 0.5, type, amount);
        drops.put(id, drop);
        latestDrop = drop;
        return drop;
    }

    private static String dropJson(Drop drop) {
        return "{\"id\":" + drop.id + ",\"x\":" + drop.x + ",\"y\":" + drop.y
                + ",\"z\":" + drop.z + ",\"type\":" + drop.type
                + ",\"amount\":" + drop.amount + "}";
    }

    private static void updateSurvival(double dt) {
        if (creativeMode) {
            hunger = 100;
            thirst = 100;
            gasoline = Math.max(gasoline, 25);
            return;
        }
        hungerClock += dt;
        thirstClock += dt;
        if (hungerClock >= 75.0) {
            hunger = Math.max(0, hunger - (int) (hungerClock / 75.0));
            hungerClock %= 75.0;
        }
        if (thirstClock >= 55.0) {
            thirst = Math.max(0, thirst - (int) (thirstClock / 55.0));
            thirstClock %= 55.0;
        }
        if (hunger == 0 || thirst == 0) {
            starvationClock += dt;
            if (starvationClock >= 3.0) {
                health = Math.max(0, health - 1);
                starvationClock = 0;
            }
        } else {
            starvationClock = 0;
        }
    }

    @JSExport
    public static void voxelSetRenderDistance(int chunks) {
        loadRadius = Math.max(1, Math.min(3, chunks));
        updateLoadedChunks();
        chunkRevision++;
    }

    @JSExport
    public static String voxelTick(double dt, int input, double viewYaw) {
        yaw = viewYaw;
        dt = Math.min(dt, 0.05);
        if (health > 0) {
            double forward = ((input & 1) != 0 ? 1 : 0) - ((input & 2) != 0 ? 1 : 0);
            double side = ((input & 8) != 0 ? 1 : 0) - ((input & 4) != 0 ? 1 : 0);
            double length = Math.sqrt(forward * forward + side * side);
            if (length > 0) {
                forward /= length;
                side /= length;
                double speed = (vehicleActive ? 10.0 : ((input & 16) != 0 ? 7.0 : 4.5)) * dt;
                double nextX = x + (-Math.sin(yaw) * forward + Math.cos(yaw) * side) * speed;
                double nextZ = z + (-Math.cos(yaw) * forward - Math.sin(yaw) * side) * speed;
                double feetY = y - EYE_HEIGHT;
                if (nextX > 1 && nextX < worldWidth - 1) {
                    double stepFeet = grounded && intersectsSolidBlock(nextX, feetY, z)
                            ? stepUpFeet(nextX, z, feetY) : feetY;
                    if (stepFeet > feetY) {
                        y = stepFeet + EYE_HEIGHT;
                        grounded = true;
                        verticalVelocity = 0;
                        feetY = stepFeet;
                    }
                    if (!intersectsSolidBlock(nextX, feetY, z)) x = nextX;
                }
                if (nextZ > 1 && nextZ < worldDepth - 1) {
                    double stepFeet = grounded && intersectsSolidBlock(x, feetY, nextZ)
                            ? stepUpFeet(x, nextZ, feetY) : feetY;
                    if (stepFeet > feetY) {
                        y = stepFeet + EYE_HEIGHT;
                        grounded = true;
                        verticalVelocity = 0;
                        feetY = stepFeet;
                    }
                    if (!intersectsSolidBlock(x, feetY, nextZ)) z = nextZ;
                }
            }
            updateLoadedChunks();
            boolean jumpDown = (input & 32) != 0;
            if (jumpDown && !jumpWasDown && grounded) {
                verticalVelocity = 8.0;
                grounded = false;
                fallStartFeet = y - EYE_HEIGHT;
            }
            jumpWasDown = jumpDown;
            double feetY = y - EYE_HEIGHT;
            double maxSupportHeight = feetY + (grounded ? STEP_HEIGHT : 0.0);
            double floor = groundAtPlayer(x, z, maxSupportHeight) + EYE_HEIGHT;
            if (grounded && feetY - (floor - EYE_HEIGHT) > STEP_HEIGHT) {
                grounded = false;
                fallStartFeet = feetY;
            }
            if (!grounded) {
                verticalVelocity -= 22.0 * dt;
                double nextY = y + verticalVelocity * dt;
                double currentFeet = y - EYE_HEIGHT;
                double nextFeet = nextY - EYE_HEIGHT;
                double currentY = y;
                int ceiling = verticalVelocity > 0 ? firstSolidBlock(x, nextFeet, z) : -1;
                boolean landed = false;
                if (ceiling >= 0) {
                    y = currentY;
                    verticalVelocity = 0;
                } else {
                    double landingFloor = groundAtPlayer(x, z, currentFeet) + EYE_HEIGHT;
                    if (verticalVelocity < 0 && nextY <= landingFloor) {
                        y = landingFloor;
                        verticalVelocity = 0;
                        grounded = true;
                        landed = true;
                    } else {
                        y = nextY;
                    }
                }
                if (landed) {
                    double fallDistance = fallStartFeet - (y - EYE_HEIGHT);
                    int fallDamage = Math.max(0, (int) Math.floor((fallDistance - 3.0) * 10.0));
                    applyDamage(fallDamage);
                }
            } else {
                y = floor;
            }
        } else {
            jumpWasDown = false;
        }
        updateDropPhysics(dt);
        updateSurvival(dt);
        if (vehicleActive) {
            vehicleFuelClock += dt;
            if (vehicleFuelClock >= 12.0 && gasoline > 0) {
                gasoline--;
                vehicleFuelClock = 0;
            }
            if (gasoline <= 0) vehicleActive = false;
        }
        return "{\"x\":" + x + ",\"y\":" + y + ",\"z\":" + z
                + ",\"yaw\":" + yaw + ",\"health\":" + health
                + ",\"hunger\":" + hunger + ",\"thirst\":" + thirst + "}";
    }

    @JSExport
    public static String voxelWorld() {
        StringBuilder json = new StringBuilder("[");
        boolean first = true;
        for (Map.Entry<Integer, Chunk> entry : chunks.entrySet()) {
            int chunkX = entry.getKey() / 1024;
            int chunkZ = entry.getKey() % 1024;
            int startX = chunkX * CHUNK_SIZE;
            int startZ = chunkZ * CHUNK_SIZE;
            Chunk chunk = entry.getValue();
            for (int localX = 0; localX < CHUNK_SIZE && startX + localX < worldWidth; localX++) {
                for (int by = 0; by < worldHeight; by++) {
                    for (int localZ = 0; localZ < CHUNK_SIZE && startZ + localZ < worldDepth; localZ++) {
                        byte block = chunk.get(localX, by, localZ);
                        if (block == AIR || !isVisibleBlock(startX + localX, by, startZ + localZ, block)) continue;
                        if (!first) json.append(',');
                        first = false;
                        json.append("{\"x\":").append(startX + localX).append(",\"y\":").append(by)
                                .append(",\"z\":").append(startZ + localZ).append(",\"t\":").append(block).append('}');
                    }
                }
            }
        }
        return json.append(']').toString();
    }

    @JSExport
    public static String voxelFallingBlocks() {
        StringBuilder json = new StringBuilder("[");
        boolean first = true;
        for (FallingStack stack : fallingStacks) {
            for (int index = 0; index < stack.blocks.length; index++) {
                if (!first) json.append(',');
                first = false;
                json.append("{\"id\":").append(stack.id * 1024 + index)
                        .append(",\"x\":").append(stack.x)
                        .append(",\"y\":").append(stack.bottomY + index)
                        .append(",\"z\":").append(stack.z)
                        .append(",\"t\":").append(stack.blocks[index]).append('}');
            }
        }
        return json.append(']').toString();
    }

    @JSExport
    public static int voxelChunkRevision() {
        return chunkRevision;
    }

    @JSExport
    public static int voxelWorldWidth() {
        return worldWidth;
    }

    @JSExport
    public static int voxelWorldHeight() {
        return worldHeight;
    }

    @JSExport
    public static int voxelWorldDepth() {
        return worldDepth;
    }

    @JSExport
    public static boolean voxelEdit(int bx, int by, int bz, boolean place, int type) {
        if (!inside(bx, by, bz)) return false;
        if (place) {
            if (!isPlaceable(type)) return false;
                if (type >= inventory.length || (!creativeMode && inventory[type] == 0)
                    || getBlock(bx, by, bz) != AIR) return false;
                double playerFeet = y - EYE_HEIGHT;
                double playerHead = playerFeet + PLAYER_HEIGHT;
                boolean overlapsPlayer = bx + 1 > x - PLAYER_RADIUS && bx < x + PLAYER_RADIUS
                    && by + 1 > playerFeet && by < playerHead
                    && bz + 1 > z - PLAYER_RADIUS && bz < z + PLAYER_RADIUS;
                if (overlapsPlayer) return false;
            setBlock(bx, by, bz, (byte) type, false);
            if (!creativeMode) inventory[type]--;
        } else {
            type = getBlock(bx, by, bz);
            if (type == AIR) return false;
            int requiredPickaxe = requiredPickaxeLevel(type);
            if (requiredPickaxe > pickaxeLevel()) return false;
            setBlock(bx, by, bz, AIR, false);
            int amount = type == WOOD && crafted[4] ? 2
                    : type == IRON_ORE && pickaxeLevel() >= 3 ? 2
                    : type == COPPER_ORE && crafted[3] ? 2 : 1;
            createDrop(bx, by, bz, type, amount);
        }
        editedBlocks.put(blockKey(bx, by, bz), place ? (byte) type : AIR);
        chunkRevision++;
        recordEdit(bx, by, bz, place, type);
        return true;
    }

    private static void recordEdit(int bx, int by, int bz, boolean place, int type) {
        if (!firstEdit) editHistory.append(',');
        firstEdit = false;
        editHistory.append("{\"x\":").append(bx).append(",\"y\":").append(by)
                .append(",\"z\":").append(bz).append(",\"place\":").append(place)
                .append(",\"type\":").append(type).append('}');
    }

    private static boolean isPlaceable(int type) {
        return (type >= GRASS && type <= LEAVES) || (type >= CRAFTING_TABLE && type <= CRYSTAL)
                || type == TORCH_BLOCK || type == LANTERN_BLOCK;
    }

    private static int requiredPickaxeLevel(int block) {
        if (block == STONE || block == COAL_ORE || block == COBBLESTONE || block == TIN_ORE) return 1;
        if (block == COPPER_ORE || block == IRON_ORE || block == LEAD_ORE) return 2;
        if (block == CRYSTAL || block == URANIUM_ORE) return 3;
        return 0;
    }

    private static int pickaxeLevel() {
        if (selectedPickaxe == 3 && crafted[3]) return 3;
        if (selectedPickaxe == 15 && crafted[15]) return 2;
        if (selectedPickaxe == 14 && crafted[14]) return 1;
        return 0;
    }

    @JSExport
    public static boolean voxelSelectPickaxe(int recipe) {
        boolean pickaxe = recipe == 3 || recipe == 14 || recipe == 15;
        boolean otherTool = recipe == 2 || recipe == 4 || (recipe >= 19 && recipe <= 28);
        if ((!pickaxe && !otherTool) || recipe >= crafted.length || !crafted[recipe]) return false;
        selectedPickaxe = pickaxe ? recipe : 0;
        return true;
    }

    @JSExport
    public static boolean voxelCanMine(int block) {
        return creativeMode || requiredPickaxeLevel(block) <= pickaxeLevel();
    }

    @JSExport
    public static boolean voxelToggleVehicle() {
        if (vehicleActive) {
            vehicleActive = false;
            return true;
        }
        if (gasoline <= 0) return false;
        vehicleActive = true;
        return true;
    }

    @JSExport
    public static boolean voxelCraftSupply(int kind) {
        if (!nearCraftingTable() && !creativeMode) return false;
        if (kind == 1) {
            if (!creativeMode && (inventory[PLANKS] < 1 || resources[2] < 1
                    || !canAddStack(inventory[FOOD_SLOT], 1, 10))) return false;
            if (!creativeMode) { inventory[PLANKS]--; resources[2]--; }
            inventory[FOOD_SLOT] = Math.min(99, inventory[FOOD_SLOT] + 1);
            return true;
        }
        if (kind == 2) {
            if (!creativeMode && (inventory[GLASS] < 1 || inventory[SAND] < 1
                    || !canAddStack(inventory[WATER_SLOT], 1, 10))) return false;
            if (!creativeMode) { inventory[GLASS]--; inventory[SAND]--; }
            inventory[WATER_SLOT] = Math.min(99, inventory[WATER_SLOT] + 1);
            return true;
        }
        return false;
    }

    @JSExport
    public static boolean voxelUseSupply(int kind) {
        if (kind == 1 && inventory[FOOD_SLOT] > 0 && hunger < 100) {
            inventory[FOOD_SLOT]--;
            hunger = Math.min(100, hunger + 35);
            return true;
        }
        if (kind == 2 && inventory[WATER_SLOT] > 0 && thirst < 100) {
            inventory[WATER_SLOT]--;
            thirst = Math.min(100, thirst + 45);
            return true;
        }
        return false;
    }

    @JSExport
    public static boolean voxelCanCraftFuel() {
        return creativeMode || (nearCraftingTable() && resources[1] >= 4 && resources[2] >= 2);
    }

    @JSExport
    public static boolean voxelCraftFuel() {
        if (!voxelCanCraftFuel()) return false;
        if (!creativeMode) {
            resources[1] -= 4;
            resources[2] -= 2;
        }
        gasoline = Math.min(99, gasoline + 5);
        return true;
    }

    @JSExport
    public static String voxelVehicleState() {
        return "{\"active\":" + vehicleActive + ",\"fuel\":" + gasoline + "}";
    }

    private static boolean isDurableEquipment(int recipe) {
        return recipe == 2 || recipe == 3 || recipe == 4 || recipe == 14 || recipe == 15
                || (recipe >= 19 && recipe <= 28);
    }

    private static int maxDurability(int recipe) {
        if (recipe == 14 || recipe == 19 || recipe == 21 || recipe == 23 || recipe == 26) return 60;
        if (recipe == 15 || recipe == 20 || recipe == 22 || recipe == 24 || recipe == 27) return 130;
        if (recipe == 3 || recipe == 25 || recipe == 28) return 250;
        return 180;
    }

    @JSExport
    public static int voxelEquipmentDurability(int recipe) {
        if (recipe < 1 || recipe >= equipmentDurability.length || !crafted[recipe]) return 0;
        return equipmentDurability[recipe];
    }

    @JSExport
    public static int voxelWearEquipment(int recipe) {
        if (!isDurableEquipment(recipe) || !crafted[recipe]) return 0;
        equipmentDurability[recipe] = Math.max(0, equipmentDurability[recipe] - 1);
        if (equipmentDurability[recipe] == 0) {
            crafted[recipe] = false;
            if (selectedPickaxe == recipe) selectedPickaxe = 0;
            return 0;
        }
        return equipmentDurability[recipe];
    }

    @JSExport
    public static void voxelBreakEquipment(int recipe) {
        if (recipe < 2 || recipe > 31) return;
        crafted[recipe] = false;
        equipmentDurability[recipe] = 0;
        if (selectedPickaxe == recipe) selectedPickaxe = 0;
        if (selectedArmor == recipe) selectedArmor = 0;
    }

    @JSExport
    public static int voxelArmorLevel() {
        int recipe = selectedArmor;
        if (recipe >= 29 && recipe <= 31 && crafted[recipe]) return recipe - 28;
        return crafted[31] ? 3 : crafted[30] ? 2 : crafted[29] ? 1 : 0;
    }

    @JSExport
    public static boolean voxelEquipArmor(int recipe) {
        if (recipe < 29 || recipe > 31 || !crafted[recipe]) return false;
        selectedArmor = recipe;
        return true;
    }

    @JSExport
    public static int voxelGrenadeCount() {
        return inventory[GRENADE_SLOT];
    }

    @JSExport
    public static boolean voxelUseGrenade() {
        if (inventory[GRENADE_SLOT] <= 0) return false;
        if (!creativeMode) inventory[GRENADE_SLOT]--;
        return true;
    }

    private static void applyDamage(int amount) {
        if (creativeMode || amount <= 0) return;
        int armor = voxelArmorLevel();
        int damage = armor == 3 ? Math.max(1, amount / 2)
                : armor == 2 ? Math.max(1, amount * 2 / 3)
                : armor == 1 ? Math.max(1, amount * 4 / 5) : amount;
        health = Math.max(0, health - damage);
    }

    @JSExport
    public static void voxelSetCreative(boolean enabled) {
        creativeMode = enabled;
        for (int index = 0; index < inventory.length; index++) inventory[index] = 0;
        for (int index = 0; index < resources.length; index++) resources[index] = 0;
        for (int index = 0; index < crafted.length; index++) crafted[index] = false;
        for (int index = 0; index < discoveredRecipes.length; index++) discoveredRecipes[index] = false;
        discoveredRecipes[1] = true;
        selectedPickaxe = 0;
        health = 100;
        hunger = 100;
        thirst = 100;
        hungerClock = 0;
        thirstClock = 0;
        starvationClock = 0;
        if (!creativeMode) return;
        for (int type = GRASS; type <= CRYSTAL; type++) {
            if (isPlaceable(type)) inventory[type] = 999;
        }
        inventory[MEDKIT_SLOT] = 999;
        inventory[FOOD_SLOT] = 999;
        inventory[WATER_SLOT] = 999;
        inventory[GRENADE_SLOT] = 999;
        inventory[STICK_SLOT] = 999;
        for (int index = 0; index < resources.length; index++) resources[index] = 999;
        for (int index = 1; index < crafted.length; index++) crafted[index] = true;
        selectedPickaxe = 3;
        selectedArmor = 31;
    }

    @JSExport
    public static boolean voxelIsCreative() {
        return creativeMode;
    }

    private static int ceilStack(int count, int stackSize) {
        if (count <= 0) return 0;
        int stacks = (count + stackSize - 1) / stackSize;
        if (stacks <= 1) return 1;
        if (stacks <= 2) return 2;
        if (stacks <= 4) return 4;
        if (stacks <= 8) return 8;
        if (stacks <= 16) return 16;
        return 32;
    }

    private static boolean isEquipmentRecipe(int recipe) {
        return recipe == 2 || recipe == 3 || recipe == 4 || (recipe >= 5 && recipe <= 7)
                || recipe == 12 || recipe == 13 || recipe == 14 || recipe == 15
                || (recipe >= 19 && recipe <= 31);
    }

    private static int equipmentSlots(int recipe) {
        return recipe >= 29 && recipe <= 31 ? 4
                : recipe == 5 || recipe == 6 || recipe == 7 || recipe == 12 || recipe == 13 ? 4 : 2;
    }

    private static int inventoryUsedSlots() {
        int used = 0;
        for (int type = 1; type <= LANTERN_BLOCK; type++) {
            if (isPlaceable(type)) used += ceilStack(inventory[type], 64);
        }
        used += ceilStack(inventory[STICK_SLOT], 64);
        for (int amount : resources) used += ceilStack(amount, 99);
        used += ceilStack(inventory[MEDKIT_SLOT], 10);
        used += ceilStack(inventory[FOOD_SLOT], 10);
        used += ceilStack(inventory[WATER_SLOT], 10);
        used += ceilStack(inventory[GRENADE_SLOT], 5);
        for (int recipe = 2; recipe < crafted.length; recipe++) {
            if (crafted[recipe] && isEquipmentRecipe(recipe)) used += equipmentSlots(recipe);
        }
        return used;
    }

    private static boolean canAddStack(int current, int amount, int stackSize) {
        return creativeMode || inventoryUsedSlots() - ceilStack(current, stackSize)
                + ceilStack(current + amount, stackSize) <= 32;
    }

    private static boolean canReceiveDrop(Drop drop) {
        int type = drop.type;
        if (type >= 40 && type <= 71) {
            int recipe = type - 40;
            return recipe >= 2 && recipe <= 31 && (crafted[recipe]
                    || inventoryUsedSlots() + equipmentSlots(recipe) <= 32);
        }
        if (type == IRON_ORE) return resources[0] + drop.amount <= 999 && canAddStack(resources[0], drop.amount, 99);
        if (type == COPPER_ORE) return resources[1] + drop.amount <= 999 && canAddStack(resources[1], drop.amount, 99);
        if (type == COAL_ORE) return resources[2] + drop.amount <= 999 && canAddStack(resources[2], drop.amount, 99);
        if (type == TIN_ORE) return resources[3] + drop.amount <= 999 && canAddStack(resources[3], drop.amount, 99);
        if (type == LEAD_ORE) return resources[4] + drop.amount <= 999 && canAddStack(resources[4], drop.amount, 99);
        if (type == URANIUM_ORE) return resources[5] + drop.amount <= 999 && canAddStack(resources[5], drop.amount, 99);
        if (type == MEDKIT_SLOT) return inventory[MEDKIT_SLOT] + drop.amount <= 999 && canAddStack(inventory[MEDKIT_SLOT], drop.amount, 10);
        if (type == FOOD_SLOT) return inventory[FOOD_SLOT] + drop.amount <= 999 && canAddStack(inventory[FOOD_SLOT], drop.amount, 10);
        if (type == WATER_SLOT) return inventory[WATER_SLOT] + drop.amount <= 999 && canAddStack(inventory[WATER_SLOT], drop.amount, 10);
        if (type == GRENADE_SLOT) return inventory[GRENADE_SLOT] + drop.amount <= 999 && canAddStack(inventory[GRENADE_SLOT], drop.amount, 5);
        if (type == STICK_SLOT) return inventory[STICK_SLOT] + drop.amount <= 999 && canAddStack(inventory[STICK_SLOT], drop.amount, 64);
        if (isPlaceable(type)) return inventory[type] + drop.amount <= 999 && canAddStack(inventory[type], drop.amount, 64);
        return false;
    }

    @JSExport
    public static int voxelInventoryUsedSlots() {
        return inventoryUsedSlots();
    }

    @JSExport
    public static String voxelInventory() {
        StringBuilder json = new StringBuilder("[");
        for (int type = 0; type < inventory.length; type++) {
            if (type > 0) json.append(',');
            json.append(inventory[type]);
        }
        return json.append(']').toString();
    }

    @JSExport
    public static String voxelResources() {
        StringBuilder json = new StringBuilder("[");
        for (int index = 0; index < resources.length; index++) {
            if (index > 0) json.append(',');
            json.append(resources[index]);
        }
        return json.append(']').toString();
    }

    @JSExport
    public static boolean voxelCanCraft(int recipe) {
        if (recipe < 1 || recipe > 33) return false;
        if (creativeMode) return true;
        boolean repeatable = recipe == 1 || (recipe >= 8 && recipe <= 11) || recipe == 32 || recipe == 33;
        if (!repeatable && crafted[recipe]) return false;
        if (((recipe >= 2 && recipe <= 7) || (recipe >= 12 && recipe <= 31)) && !nearCraftingTable()) return false;
        if (creativeMode) return true;
        if (recipe == 1 && !canAddStack(inventory[CRAFTING_TABLE], 1, 64)) return false;
        if (recipe == 8 && !canAddStack(inventory[PLANKS], 4, 64)) return false;
        if (recipe == 9 && !canAddStack(inventory[COBBLESTONE], 4, 64)) return false;
        if (recipe == 10 && !canAddStack(inventory[BRICKS], 4, 64)) return false;
        if (recipe == 11 && !canAddStack(inventory[GLASS], 4, 64)) return false;
        if (recipe == 32 && !canAddStack(inventory[STICK_SLOT], 4, 64)) return false;
        if (recipe == 33 && !canAddStack(inventory[TORCH_BLOCK], 4, 64)) return false;
        if (isEquipmentRecipe(recipe) && !crafted[recipe]
                && inventoryUsedSlots() + equipmentSlots(recipe) > 32) return false;
        if (recipe == 1) return inventory[WOOD] >= 4;
        if (recipe == 2) return resources[0] >= 2 && inventory[WOOD] >= 1;
        if (recipe == 3 || recipe == 4) return resources[0] >= 3 && inventory[WOOD] >= 2;
        if (recipe == 5) return resources[0] >= 4 && resources[1] >= 2 && inventory[WOOD] >= 1;
        if (recipe == 6) return resources[0] >= 7 && resources[1] >= 4
                && resources[2] >= 2 && inventory[WOOD] >= 2;
        if (recipe == 7) return resources[0] >= 6 && resources[1] >= 2
                && resources[2] >= 1 && inventory[WOOD] >= 2;
        if (recipe == 8) return inventory[WOOD] >= 1;
        if (recipe == 9) return inventory[STONE] >= 4;
        if (recipe == 10) return inventory[STONE] >= 4 && resources[2] >= 1;
        if (recipe == 11) return inventory[SAND] >= 4 && resources[2] >= 1;
        if (recipe == 12) return resources[0] >= 5 && resources[1] >= 3
                && resources[2] >= 2 && inventory[WOOD] >= 2;
        if (recipe == 14) return inventory[PLANKS] >= 3 && inventory[WOOD] >= 2;
        if (recipe == 15) return inventory[COBBLESTONE] >= 3 && inventory[WOOD] >= 2;
        if (recipe == 16) return resources[0] >= 3 && resources[1] >= 2;
        if (recipe == 17) return resources[0] >= 4 && resources[1] >= 3 && resources[2] >= 1;
        if (recipe == 18) return resources[0] >= 2 && resources[1] >= 4;
        if (recipe == 32) return inventory[PLANKS] >= 2;
        if (recipe == 33) return inventory[STICK_SLOT] >= 1 && resources[2] >= 1;
        if (recipe == 19) return inventory[PLANKS] >= 2 && inventory[WOOD] >= 1;
        if (recipe == 20) return inventory[COBBLESTONE] >= 2 && inventory[WOOD] >= 1;
        if (recipe == 21) return inventory[PLANKS] >= 3 && inventory[WOOD] >= 1;
        if (recipe == 22) return inventory[COBBLESTONE] >= 3 && inventory[WOOD] >= 1;
        if (recipe == 23) return inventory[PLANKS] >= 1 && inventory[WOOD] >= 1;
        if (recipe == 24) return inventory[COBBLESTONE] >= 1 && inventory[WOOD] >= 1;
        if (recipe == 25) return resources[0] >= 2 && inventory[WOOD] >= 1;
        if (recipe == 26) return inventory[PLANKS] >= 2 && inventory[WOOD] >= 1;
        if (recipe == 27) return inventory[COBBLESTONE] >= 2 && inventory[WOOD] >= 1;
        if (recipe == 28) return resources[0] >= 2 && inventory[WOOD] >= 1;
        if (recipe == 29) return resources[1] >= 4 && resources[2] >= 1 && inventory[WOOD] >= 2;
        if (recipe == 30) return resources[0] >= 6 && resources[1] >= 2 && inventory[WOOD] >= 2;
        if (recipe == 31) return resources[0] >= 8 && resources[5] >= 1 && inventory[WOOD] >= 2;
        return resources[0] >= 8 && resources[1] >= 5
                && resources[2] >= 3 && inventory[WOOD] >= 2;
    }

    @JSExport
    public static boolean voxelCraft(int recipe) {
        if (!voxelCanCraft(recipe)) return false;
        if (creativeMode) {
            crafted[recipe] = true;
            return true;
        }
        if (recipe == 1) {
            inventory[WOOD] -= 4;
            inventory[CRAFTING_TABLE]++;
        } else if (recipe == 2) {
            resources[0] -= 2;
            inventory[WOOD]--;
        } else if (recipe == 3 || recipe == 4) {
            resources[0] -= 3;
            inventory[WOOD] -= 2;
        } else if (recipe == 5) {
            resources[0] -= 4;
            resources[1] -= 2;
            inventory[WOOD]--;
        } else if (recipe == 6) {
            resources[0] -= 7;
            resources[1] -= 4;
            resources[2] -= 2;
            inventory[WOOD] -= 2;
        } else if (recipe == 7) {
            resources[0] -= 6;
            resources[1] -= 2;
            resources[2]--;
            inventory[WOOD] -= 2;
        } else if (recipe == 8) {
            inventory[WOOD]--;
            inventory[PLANKS] += 4;
        } else if (recipe == 9) {
            inventory[STONE] -= 4;
            inventory[COBBLESTONE] += 4;
        } else if (recipe == 10) {
            inventory[STONE] -= 4;
            resources[2]--;
            inventory[BRICKS] += 4;
        } else if (recipe == 11) {
            inventory[SAND] -= 4;
            resources[2]--;
            inventory[GLASS] += 4;
        } else if (recipe == 12) {
            resources[0] -= 5;
            resources[1] -= 3;
            resources[2] -= 2;
            inventory[WOOD] -= 2;
        } else if (recipe == 14) {
            inventory[PLANKS] -= 3;
            inventory[WOOD] -= 2;
        } else if (recipe == 15) {
            inventory[COBBLESTONE] -= 3;
            inventory[WOOD] -= 2;
        } else if (recipe == 16) {
            resources[0] -= 3;
            resources[1] -= 2;
        } else if (recipe == 17) {
            resources[0] -= 4;
            resources[1] -= 3;
            resources[2]--;
        } else if (recipe == 18) {
            resources[0] -= 2;
            resources[1] -= 4;
        } else if (recipe == 19 || recipe == 26) {
            inventory[PLANKS] -= recipe == 19 ? 2 : 2;
            inventory[WOOD]--;
        } else if (recipe == 20 || recipe == 24 || recipe == 27) {
            inventory[COBBLESTONE] -= recipe == 20 ? 2 : recipe == 24 ? 1 : 2;
            inventory[WOOD]--;
        } else if (recipe == 21) {
            inventory[PLANKS] -= 3;
            inventory[WOOD]--;
        } else if (recipe == 22) {
            inventory[COBBLESTONE] -= 3;
            inventory[WOOD]--;
        } else if (recipe == 23) {
            inventory[PLANKS]--;
            inventory[WOOD]--;
        } else if (recipe == 25 || recipe == 28) {
            resources[0] -= 2;
            inventory[WOOD]--;
        } else if (recipe == 29) {
            resources[1] -= 4;
            resources[2]--;
            inventory[WOOD] -= 2;
        } else if (recipe == 30) {
            resources[0] -= 6;
            resources[1] -= 2;
            inventory[WOOD] -= 2;
        } else if (recipe == 31) {
            resources[0] -= 8;
            resources[5]--;
            inventory[WOOD] -= 2;
        } else if (recipe == 32) {
            inventory[PLANKS] -= 2;
            inventory[STICK_SLOT] += 4;
        } else if (recipe == 33) {
            inventory[STICK_SLOT]--;
            resources[2]--;
            inventory[TORCH_BLOCK] += 4;
        } else {
            resources[0] -= 8;
            resources[1] -= 5;
            resources[2] -= 3;
            inventory[WOOD] -= 2;
        }
        crafted[recipe] = true;
        if (recipe >= 29 && recipe <= 31) selectedArmor = recipe;
        if (isDurableEquipment(recipe)) equipmentDurability[recipe] = maxDurability(recipe);
        return true;
    }

    @JSExport
    public static boolean voxelHasCrafted(int item) {
        return item >= 1 && item < crafted.length && crafted[item];
    }

    @JSExport
    public static boolean voxelNearCraftingTable() {
        return nearCraftingTable();
    }

    private static boolean nearCraftingTable() {
        int centerX = (int) x;
        int centerY = (int) (y - 1.65);
        int centerZ = (int) z;
        for (int bx = centerX - 4; bx <= centerX + 4; bx++) {
            for (int bz = centerZ - 4; bz <= centerZ + 4; bz++) {
                for (int by = Math.max(0, centerY - 2); by <= Math.min(worldHeight - 1, centerY + 2); by++) {
                    if (getBlock(bx, by, bz) == CRAFTING_TABLE) return true;
                }
            }
        }
        return false;
    }

    @JSExport
    public static String voxelPickups() {
        StringBuilder json = new StringBuilder("[");
        boolean first = true;
        for (Pickup pickup : pickups.values()) {
            if (!first) json.append(',');
            first = false;
            json.append("{\"id\":").append(pickup.id)
                    .append(",\"x\":").append(pickup.x).append(",\"y\":").append(pickup.y)
                    .append(",\"z\":").append(pickup.z).append(",\"weapon\":").append(pickup.weapon)
                    .append(",\"amount\":").append(pickup.amount).append('}');
        }
        return json.append(']').toString();
    }

    @JSExport
    public static String voxelDrops() {
        StringBuilder json = new StringBuilder("[");
        boolean first = true;
        for (Drop drop : drops.values()) {
            if (!first) json.append(',');
            first = false;
            json.append(dropJson(drop));
        }
        return json.append(']').toString();
    }

    @JSExport
    public static String voxelLatestDrop() {
        return latestDrop == null ? "null" : dropJson(latestDrop);
    }

    @JSExport
    public static void voxelApplyDrop(int id, double dx, double dy, double dz, int type, int amount) {
        if (id < 0 || !inside((int) Math.floor(dx), (int) Math.floor(dy), (int) Math.floor(dz))
                || type <= AIR || type > 71 || amount < 1 || amount > 999) return;
        if (!drops.containsKey(id)) drops.put(id, new Drop(id, dx, dy, dz, type, amount));
    }

    @JSExport
    public static boolean voxelDropItem(int itemCode, int amount) {
        if (creativeMode || amount <= 0 || amount > 999) return false;
        int dropType = itemCode;
        if ((itemCode >= 1 && itemCode <= 19) || itemCode == TORCH_BLOCK || itemCode == LANTERN_BLOCK) {
            if (isPlaceable(itemCode)) {
                if (inventory[itemCode] < amount) return false;
                inventory[itemCode] -= amount;
            } else {
                int resourceIndex = itemCode == IRON_ORE ? 0 : itemCode == COPPER_ORE ? 1
                        : itemCode == COAL_ORE ? 2 : itemCode == TIN_ORE ? 3
                        : itemCode == LEAD_ORE ? 4 : itemCode == URANIUM_ORE ? 5 : -1;
                if (resourceIndex < 0 || resources[resourceIndex] < amount) return false;
                resources[resourceIndex] -= amount;
            }
        } else if ((itemCode >= 20 && itemCode <= 23) || itemCode == STICK_SLOT) {
            int inventorySlot = itemCode;
            if (inventory[inventorySlot] < amount) return false;
            inventory[inventorySlot] -= amount;
        } else if (itemCode >= 40 && itemCode <= 71) {
            int recipe = itemCode - 40;
            if (recipe < 2 || recipe > 31 || !crafted[recipe]) return false;
            boolean firearm = recipe == 5 || recipe == 6 || recipe == 7 || recipe == 12 || recipe == 13;
            if (firearm) {
                if (amount < 1 || amount > 100) amount = 100;
            } else if (isDurableEquipment(recipe)) {
                amount = Math.max(1, equipmentDurability[recipe]);
            } else {
                amount = 1;
            }
            crafted[recipe] = false;
            equipmentDurability[recipe] = 0;
            if (recipe == selectedPickaxe) selectedPickaxe = 0;
            if (recipe == selectedArmor) selectedArmor = 0;
        } else {
            return false;
        }
        int bx = Math.max(1, Math.min(worldWidth - 2, (int) Math.floor(x + Math.sin(yaw) * 1.1)));
        int by = Math.max(1, Math.min(worldHeight - 2, (int) Math.floor(y - EYE_HEIGHT)));
        int bz = Math.max(1, Math.min(worldDepth - 2, (int) Math.floor(z + Math.cos(yaw) * 1.1)));
        createDrop(bx, by, bz, dropType, amount);
        chunkRevision++;
        return true;
    }

    @JSExport
    public static String voxelCollectDrop(int id) {
        Drop drop = drops.get(id);
        if (drop == null || (!creativeMode && !canReceiveDrop(drop))) return "null";
        drops.remove(id);
        if (!creativeMode) {
            if (drop.type == IRON_ORE) resources[0] = Math.min(999, resources[0] + drop.amount);
            else if (drop.type == COPPER_ORE) resources[1] = Math.min(999, resources[1] + drop.amount);
            else if (drop.type == COAL_ORE) resources[2] = Math.min(999, resources[2] + drop.amount);
            else if (drop.type == TIN_ORE) resources[3] = Math.min(999, resources[3] + drop.amount);
            else if (drop.type == LEAD_ORE) resources[4] = Math.min(999, resources[4] + drop.amount);
            else if (drop.type == URANIUM_ORE) resources[5] = Math.min(999, resources[5] + drop.amount);
            else if ((drop.type >= 20 && drop.type <= 23) || drop.type == STICK_SLOT) {
                inventory[drop.type] = Math.min(999, inventory[drop.type] + drop.amount);
            } else if (drop.type >= 40 && drop.type <= 71) {
                int recipe = drop.type - 40;
                if (recipe >= 2 && recipe <= 31) {
                    crafted[recipe] = true;
                    if (isDurableEquipment(recipe)) equipmentDurability[recipe] = Math.max(1, drop.amount);
                }
            } else if (isPlaceable(drop.type)) {
                inventory[drop.type] = Math.min(999, inventory[drop.type] + drop.amount);
            }
        }
        chunkRevision++;
        return "{\"type\":" + drop.type + ",\"amount\":" + drop.amount + "}";
    }

    @JSExport
    public static void voxelApplyDropCollection(int id) {
        drops.remove(id);
        chunkRevision++;
    }

    @JSExport
    public static int voxelCollectPickup(int id) {
        Pickup pickup = pickups.get(id);
        if (pickup == null) return 0;
        if (!creativeMode && pickup.weapon == 6 && !canAddStack(inventory[MEDKIT_SLOT], pickup.amount, 10)) return 0;
        if (!creativeMode && pickup.weapon == 7 && !canAddStack(inventory[GRENADE_SLOT], pickup.amount, 5)) return 0;
        if (!creativeMode && pickup.weapon == 13 && !canAddStack(inventory[LANTERN_BLOCK], pickup.amount, 32)) return 0;
        if (!creativeMode && pickup.weapon >= 8 && pickup.weapon <= 12) {
            int[] recipesForSpace = { 0, 5, 6, 7, 12, 13 };
            int recipeForSpace = recipesForSpace[pickup.weapon - 7];
            if (!crafted[recipeForSpace] && inventoryUsedSlots() + equipmentSlots(recipeForSpace) > 32) return 0;
        }
        pickups.remove(id);
        collectedPickups.add(id);
        chunkRevision++;
        if (pickup.weapon == 6) {
            if (!creativeMode) inventory[MEDKIT_SLOT] = Math.min(99, inventory[MEDKIT_SLOT] + pickup.amount);
            return -pickup.amount;
        }
        if (pickup.weapon == 7) {
            if (!creativeMode) inventory[GRENADE_SLOT] = Math.min(99, inventory[GRENADE_SLOT] + pickup.amount);
            return -100 - pickup.amount;
        }
        if (pickup.weapon == 13) {
            if (!creativeMode) inventory[LANTERN_BLOCK] = Math.min(999, inventory[LANTERN_BLOCK] + pickup.amount);
            return -200 - pickup.amount;
        }
        if (pickup.weapon >= 8 && pickup.weapon <= 12) {
            int[] recipes = { 0, 5, 6, 7, 12, 13 };
            int recipe = recipes[pickup.weapon - 7];
            crafted[recipe] = true;
            return 100000 + recipe * 1000 + pickup.amount;
        }
        return pickup.weapon * 100 + pickup.amount;
    }

    @JSExport
    public static void voxelApplyPickup(int id) {
        collectedPickups.add(id);
        pickups.remove(id);
        chunkRevision++;
    }

    @JSExport
    public static String voxelPickupHistory() {
        StringBuilder json = new StringBuilder("[");
        boolean first = true;
        for (int id : collectedPickups) {
            if (id < 0) continue;
            if (!first) json.append(',');
            first = false;
            json.append(id);
        }
        return json.append(']').toString();
    }

    @JSExport
    public static void voxelAddBlocks(int type, int amount) {
        if (!isPlaceable(type)) return;
        if (type >= inventory.length || amount < 1 || amount > 100) return;
        if (!canAddStack(inventory[type], amount, 64)) return;
        inventory[type] = creativeMode ? 999 : Math.min(999, inventory[type] + amount);
    }

    @JSExport
    public static boolean voxelUseMedkit() {
        if (inventory[MEDKIT_SLOT] <= 0 || health >= 100) return false;
        if (!creativeMode) inventory[MEDKIT_SLOT]--;
        health = Math.min(100, health + 40);
        return true;
    }

    @JSExport
    public static String voxelEditHistory() {
        return editHistory.toString() + "]";
    }

    @JSExport
    public static void voxelApplyEdit(int bx, int by, int bz, boolean place, int type) {
        if (!inside(bx, by, bz)) return;
        if (place && !isPlaceable(type)) return;
        if (place && type < inventory.length) {
            editedBlocks.put(blockKey(bx, by, bz), (byte) type);
            setBlock(bx, by, bz, (byte) type, false);
        } else if (!place) {
            editedBlocks.put(blockKey(bx, by, bz), AIR);
            setBlock(bx, by, bz, AIR, false);
        }
        chunkRevision++;
    }

    @JSExport
    public static void voxelRecordRemoteEdit(int bx, int by, int bz, boolean place, int type) {
        if (inside(bx, by, bz) && type > AIR && type < inventory.length) {
            recordEdit(bx, by, bz, place, type);
        }
    }

    @JSExport
    public static void voxelOpponent(double ox, double oy, double oz) {
        opponentX = ox;
        opponentY = oy;
        opponentZ = oz;
    }

    @JSExport
    public static boolean voxelAttack() {
        double dx = opponentX - x;
        double dy = opponentY - y;
        double dz = opponentZ - z;
        if (dx * dx + dy * dy + dz * dz > 16) return false;
        return true;
    }

    @JSExport
    public static void voxelHit(double ax, double ay, double az) {
        voxelMeleeHit(ax, ay, az, false);
    }

    @JSExport
    public static void voxelMeleeHit(double ax, double ay, double az, boolean sword) {
        double dx = ax - x;
        double dy = ay - y;
        double dz = az - z;
        if (dx * dx + dy * dy + dz * dz <= 16) {
            applyDamage(sword ? 40 : 25);
        }
    }

    @JSExport
    public static void voxelGrenadeHit(double blastX, double blastY, double blastZ) {
        double dx = x - blastX;
        double dy = y - blastY;
        double dz = z - blastZ;
        double distanceSquared = dx * dx + dy * dy + dz * dz;
        if (distanceSquared > 64) return;
        int damage = Math.max(10, (int) Math.round(55 * (1.0 - Math.sqrt(distanceSquared) / 10.0)));
        applyDamage(damage);
    }

    @JSExport
    public static void voxelWeaponHit(int weapon) {
        int damage;
        if (weapon == 1) damage = 34;
        else if (weapon == 2) damage = 14;
        else if (weapon == 3) damage = 58;
        else if (weapon == 4) damage = 12;
        else if (weapon == 5) damage = 82;
        else return;
        applyDamage(damage);
    }

    @JSExport
    public static void voxelRespawn() {
        chooseSpawn(true);
        jumpWasDown = false;
        health = 100;
        hunger = 100;
        thirst = 100;
        hungerClock = 0;
        thirstClock = 0;
        starvationClock = 0;
    }

    @JSBody(script = "window.startVoxelClient();")
    private static native void startClient();
}
