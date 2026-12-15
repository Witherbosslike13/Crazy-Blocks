package dev.voxel;

import org.teavm.jso.JSBody;
import org.teavm.jso.JSExport;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.Set;

public final class Game {
    private static final int CHUNK_SIZE = 16;
    private static int loadRadius = 4;
    private static int queuedCenterX = Integer.MIN_VALUE;
    private static int queuedCenterZ = Integer.MIN_VALUE;
    private static int queuedRadius = -1;
    private static double chunkStreamClock;
    private static boolean initialChunksGenerated;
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
    private static final int FUEL_CAN_SLOT = 27;
    private static final int BATTERY_SLOT = 28;
    private static final int CANNED_FOOD_SLOT = 29;
    private static final int DIRTY_WATER_SLOT = 30;
    private static final int CAMPFIRE_SLOT = 31;
    private static final byte DOOR_BLOCK = 32;
    private static final byte OPEN_DOOR_BLOCK = 33;
    private static final byte FORGE_BLOCK = 34;
    private static final byte CHEST_BLOCK = 35;
    private static final byte CROP_BLOCK = 36;
    private static final byte FRUIT_BUSH_BLOCK = 37;
    private static final byte GRAVE_BLOCK = 38;
    private static final int VEG_SLOT = 33;
    private static final int FRUIT_SLOT = 34;
    private static final int FRESH_MEAT_SLOT = 39;
    private static final int MEDKIT_SLOT = 20;
    private static int worldWidth = 1000000;
    private static int worldHeight = 64;
    private static int worldDepth = 1000000;
    private static final Map<Long, Chunk> chunks = new HashMap<>();
    private static final List<Long> chunkQueue = new ArrayList<>();
    private static final Set<Long> queuedChunks = new HashSet<>();
    private static final Map<String, Byte> editedBlocks = new HashMap<>();
    private static final Map<Integer, Pickup> pickups = new HashMap<>();
    private static final Map<Integer, Drop> drops = new HashMap<>();
    private static final Map<String, GraveContents> graves = new HashMap<>();
    private static final List<FallingStack> fallingStacks = new ArrayList<>();
    private static final Set<Integer> collectedPickups = new HashSet<>();
    private static int nextFallingId = 1;
    private static int lastSpawnPoint = -1;
    private static Drop latestDrop;
    private static final int FOOD_SLOT = 21;
    private static final int WATER_SLOT = 22;
    private static final int GRENADE_SLOT = 23;
    private static final int[] inventory = new int[40];
    private static final int[] resources = new int[6];
    private static final boolean[] crafted = new boolean[55];
    private static final boolean[] discoveredRecipes = new boolean[55];
    private static final int[] equipmentDurability = new int[55];
    private static int xpPoints = 0;
    private static final int[] skillLevels = new int[4]; // 0: Fuerza, 1: Agilidad, 2: Supervivencia, 3: Mineria
    private static final int MAX_CANS = 32;
    private static final int[] cannedConditions = new int[MAX_CANS];
    private static int cannedCount = 0;
    private static final int ATTACHMENT_COUNT = 12;
    private static final int[] attachmentCounts = new int[ATTACHMENT_COUNT];
    private static int selectedPickaxe;
    private static int selectedArmor;
    private static int selectedBackpack;
    private static final StringBuilder editHistory = new StringBuilder("[");
    private static boolean firstEdit = true;
    private static boolean initialized;
    private static boolean creativeMode;
    private static int chunkRevision;
    private static int pickupRevision;
    private static int dropRevision;
    private static int dropMotionRevision;
    private static int meatFreshness = 100;
    private static int foodRevision;
    private static double cannedDecayRemainder;
    private static double meatDecayRemainder;

    private static double x = 64;
    private static double z = 64;
    private static double y;
    private static double yaw;
    private static double verticalVelocity;
    private static boolean grounded = true;
    private static boolean jumpWasDown;
    private static boolean vehicleActive;
    private static double vehicleMaxSpeed = 12.0;
    private static int gasoline = 0;
    private static double vehicleFuelClock;
    private static double malestarTimer;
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
            discoveredRecipes[36] = true;
            discoveredRecipes[39] = true;
            discoveredRecipes[40] = true;
            discoveredRecipes[41] = true;
            discoveredRecipes[43] = true;
            discoveredRecipes[44] = true;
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
            discoveredRecipes[34] = true;
            discoveredRecipes[35] = true;
            discoveredRecipes[37] = true;
            discoveredRecipes[38] = true;
            discoveredRecipes[42] = true;
        }
        if (coal) { discoveredRecipes[10] = true; discoveredRecipes[11] = true; discoveredRecipes[34] = true; discoveredRecipes[48] = true; }
        if (inventory[WOOD] > 0 || inventory[PLANKS] > 0) { discoveredRecipes[32] = true; discoveredRecipes[45] = true; }
        if (coal && inventory[STICK_SLOT] > 0) { discoveredRecipes[33] = true; discoveredRecipes[48] = true; }
        if (inventory[SAND] > 0) discoveredRecipes[11] = true;
        if (uranium) discoveredRecipes[31] = true;
        discoveredRecipes[45] = true;
        discoveredRecipes[46] = true;
        discoveredRecipes[48] = true;
        discoveredRecipes[49] = true;
        discoveredRecipes[50] = true;
        discoveredRecipes[51] = true;
    }

    @JSExport
    public static boolean voxelRecipeDiscovered(int recipe) {
        if (recipe < 1 || recipe > 51) return false;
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

    private static int biomeAt(int bx, int bz) {
        double n = noise(bx / 110.0, bz / 110.0, 777);
        if (n < -0.18) return 0; // Ciudad (caminos pavimentados y casas)
        if (n > 0.22) return 2;  // Montaña (sin casas, muchos minerales, comida y cuevas)
        return 1;                // Campo (muy pocas casas rurales, materiales y comida mediana)
    }

    @JSExport
    public static int voxelBiomeAt(int bx, int bz) {
        return biomeAt(bx, bz);
    }

    private static void chooseSpawn(boolean avoidPrevious) {
        x = 0.5;
        z = 0.5;
        updateLoadedChunks();
        y = groundAtPlayer(x, z, worldHeight) + EYE_HEIGHT;
        verticalVelocity = 0;
        grounded = true;
    }

    private static void generateChunk(int chunkX, int chunkZ) {
        Chunk chunk = new Chunk(worldHeight);
        chunks.put(chunkKey(chunkX, chunkZ), chunk);
        int startX = chunkX * CHUNK_SIZE;
        int startZ = chunkZ * CHUNK_SIZE;
        // Width and depth select the starting preset; chunk coordinates continue forever.
        int endX = startX + CHUNK_SIZE;
        int endZ = startZ + CHUNK_SIZE;

        int base = Math.max(6, Math.min(42, worldHeight / 4));
        for (int bx = startX; bx < endX; bx++) {
            for (int bz = startZ; bz < endZ; bz++) {
                int biome = biomeAt(bx, bz);
                int top = terrainHeight(bx, bz);
                boolean beach = biome != 2 && (top <= 5 || noise(bx / 32.0, bz / 32.0, 4103) < -0.48);
                boolean mountain = biome == 2 || top >= base + 9;
                boolean road = biome == 0 && (Math.floorMod(bx, 18) < 3 || Math.floorMod(bz, 18) < 3);
                for (int by = 0; by <= top; by++) {
                    boolean nearSpawn = Math.abs(bx) < 8 && Math.abs(bz) < 8;
                    boolean cave = biome != 0 && !nearSpawn && by > 4 && by < top - 1
                            && Math.abs(noise3(bx / 22.0, by / 13.0, bz / 22.0, 5121)) < (biome == 2 ? 0.14 : 0.10)
                            && noise3(bx / 43.0, by / 27.0, bz / 43.0, 5122) > -0.42;
                    byte material = cave ? AIR : by == top
                            ? (road ? COBBLESTONE : mountain ? STONE : (randomValue(bx, bz, 8877) > 0.94 ? GRAVEL : (beach ? SAND : GRASS)))
                            : (by >= top - 3 ? (mountain ? STONE : (beach ? SAND : DIRT)) : STONE);
                    if (material == STONE && biome != 0) {
                        double ore = (randomValue(bx, bz + by * 997, 9001) + 1) * 0.5;
                        if (by < worldHeight / 5 && ore > 0.9992) material = CRYSTAL;
                        else if (by < worldHeight / 3 && ore > 0.995) material = URANIUM_ORE;
                        else if (ore > 0.986) material = LEAD_ORE;
                        else if (ore > 0.974) material = TIN_ORE;
                        else if (ore > (mountain ? 0.938 : biome == 1 ? 0.952 : 0.968)) material = COPPER_ORE;
                        else if (ore > (mountain ? 0.912 : biome == 1 ? 0.935 : 0.955)) material = IRON_ORE;
                        else if (ore > (mountain ? 0.875 : biome == 1 ? 0.910 : 0.930)) material = COAL_ORE;
                    }
                    chunk.set(bx - startX, by, bz - startZ, material, false);
                }
            }
        }

        // Visible cave entrances (more frequent in Montaña)
        int centerBiome = biomeAt(startX + 8, startZ + 8);
        double caveThreshold = centerBiome == 2 ? 0.05 : 0.55;
        if (randomValue(chunkX, chunkZ, 6464) > caveThreshold) {
            int mouthX = startX + 7;
            int mouthZ = startZ + 7;
            if (Math.abs(mouthX - x) > 8 || Math.abs(mouthZ - z) > 8) {
                int surf = terrainHeight(mouthX, mouthZ);
                for (int step = 0; step < 7; step++) {
                    int cx = mouthX + step / 2;
                    int cz = mouthZ + step;
                    int cy = surf - step;
                    if (cx >= startX && cx < endX && cz >= startZ && cz < endZ && cy > 4) {
                        for (int ox = -1; ox <= 1; ox++) {
                            for (int oy = 0; oy <= 2; oy++) {
                                if (cx + ox >= startX && cx + ox < endX && cy + oy < worldHeight) {
                                    chunk.set(cx + ox - startX, cy + oy, cz - startZ, AIR, false);
                                }
                            }
                        }
                    }
                }
            }
        }

        for (int bx = startX - 2; bx < endX + 2; bx++) {
            for (int bz = startZ - 2; bz < endZ + 2; bz++) {
                if (Math.abs(bx - x) < 5 && Math.abs(bz - z) < 5) continue;
                int treeBiome = biomeAt(bx, bz);
                double treeThreshold = treeBiome == 2 ? 0.90 : treeBiome == 1 ? 0.94 : 0.99;
                if (noise(bx / 32.0, bz / 32.0, 4103) < -0.2
                        || randomValue(bx, bz, 8181) < treeThreshold) continue;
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

        for (Map.Entry<String, Byte> edit : editedBlocks.entrySet()) {
            String[] parts = edit.getKey().split(",");
            int bx = Integer.parseInt(parts[0]);
            int by = Integer.parseInt(parts[1]);
            int bz = Integer.parseInt(parts[2]);
            if (bx >= startX && bx < endX && bz >= startZ && bz < endZ) {
                chunk.set(bx - startX, by, bz - startZ, edit.getValue(), false);
            }
        }

        chunk.revision = ++chunkRevision;
    }

    private static void generateCityInChunk(Chunk chunk, int startX, int chunkZ, int endX, int endZ) {
        for (int bx = startX; bx < endX; bx++) {
            for (int bz = chunkZ; bz < endZ; bz++) {
                int biome = biomeAt(bx, bz);
                if (biome == 2) continue; // Montaña: sin casas
                int cellX = Math.floorDiv(bx, 18);
                int cellZ = Math.floorDiv(bz, 18);
                int localX = Math.floorMod(bx, 18);
                int localZ = Math.floorMod(bz, 18);
                int cellSeed = cellX * 37 + cellZ * 71 + 19;
                if (biome == 1 && (cellSeed & 15) != 3) continue; // Campo: muy pocas casas rurales
                if (biome == 0 && (cellSeed & 3) != 1) continue;  // Ciudad: casas frecuentes
                int structure = Math.floorMod(cellSeed * 31 + cellX * 17 + cellZ * 11, 6);
                int width = structure == 4 ? 6 : 7 + Math.floorMod(cellSeed * 13, 4);
                int depth = structure == 4 ? 6 : 7 + Math.floorMod(cellSeed * 29, 4);
                int minX = 9 - width / 2, maxX = minX + width - 1;
                int minZ = 9 - depth / 2, maxZ = minZ + depth - 1;
                if (localX < minX || localX > maxX || localZ < minZ || localZ > maxZ) continue;
                int centerX = cellX * 18 + 9;
                int centerZ = cellZ * 18 + 9;
                int baseY = terrainHeight(centerX, centerZ) + 1;
                int height = structure == 4 ? 6 : 3 + Math.floorMod(cellSeed * 13, 4);
                boolean edge = localX == minX || localX == maxX || localZ == minZ || localZ == maxZ;
                byte wall = structure == 0 ? BRICKS : structure == 1 ? COBBLESTONE
                        : structure == 2 || structure == 4 ? WOOD : structure == 3 ? STONE
                        : (cellSeed & 1) == 0 ? BRICKS : COBBLESTONE;
                if (!edge) {
                    if (baseY < worldHeight - 1) chunk.set(bx - startX, baseY, bz - chunkZ, PLANKS, false);
                    if (localX == 8 && localZ == 8) {
                        int pickupId = (cellX * 73856093) ^ (cellZ * 19349663);
                        if (!collectedPickups.contains(pickupId) && !pickups.containsKey(pickupId)) {
                            int lootRoll = Math.abs(cellSeed * 17 + cellX * 13 + cellZ * 31) % 14;
                            int weapon = lootRoll < 2 ? 13 : lootRoll == 2 ? 6 : lootRoll == 3 ? 7
                                    : (lootRoll == 4 || lootRoll == 5) ? 14
                                    : lootRoll == 6 ? 15 : lootRoll == 7 ? 16
                                    : (lootRoll == 8 || lootRoll == 9) ? (17 + Math.abs(cellSeed * 19 + cellZ * 7) % ATTACHMENT_COUNT)
                                    : (8 + (Math.abs(cellSeed * 13) % 5));
                            int amount = weapon == 14 ? (18 + Math.abs(cellSeed * 23 + cellX * 17) % 83)
                                    : (weapon >= 8 && weapon <= 12) ? (40 + Math.abs(cellSeed * 29 + cellX * 19) % 61) : 1;
                            pickups.put(pickupId, new Pickup(pickupId, centerX + 0.5,
                                    baseY + 1.15, centerZ + 0.5, weapon, amount));
                            pickupRevision++;
                        }
                    }
                    if (structure == 4 && localX == minX + 1 && localZ == minZ + 1 && baseY + 1 < worldHeight) {
                        chunk.set(bx - startX, baseY + 1, bz - chunkZ, WOOD, false);
                    }
                    if (baseY + height < worldHeight) chunk.set(bx - startX, baseY + height, bz - chunkZ, WOOD, false);
                    continue;
                }
                for (int by = baseY; by <= Math.min(worldHeight - 1, baseY + height); by++) {
                    boolean floor = by == baseY;
                    boolean top = by == baseY + height;
                    boolean wallLayer = edge && !top && !floor;
                    boolean doorFrame = localZ == minZ && (localX == 9 || localX == 10);
                    if (doorFrame && (by == baseY + 1 || by == baseY + 2)) {
                        if (by == baseY + 1) chunk.set(bx - startX, by, bz - chunkZ, DOOR_BLOCK, false);
                        continue;
                    }
                    boolean windowGap = wallLayer && by >= baseY + 2 &&
                        (((localX == minX || localX == maxX) && (localZ == 7 || localZ == 11))
                            || (localZ == maxZ && (localX == 7 || localX == 11)));
                    if (windowGap || (!floor && !top && !wallLayer)) continue;
                    byte material = floor ? PLANKS : top ? WOOD : wall;
                    chunk.set(bx - startX, by, bz - chunkZ, material, false);
                }
            }
        }
    }

    private static int terrainHeight(int bx, int bz) {
        int base = Math.max(6, Math.min(42, worldHeight / 4));
        // Urban districts stay level so roads and complete house foundations align.
        if (biomeAt(Math.floorDiv(bx, 18) * 18 + 9, Math.floorDiv(bz, 18) * 18 + 9) == 0) return base;
        double hills = noise(bx / 54.0, bz / 54.0, 101)
                * 4.0 + noise(bx / 22.0, bz / 22.0, 202)
                * 7.0 + noise(bx / 8.0, bz / 8.0, 303) * 2.5;
        double ridge = Math.max(0.0, noise(bx / 48.0, bz / 48.0, 909) - 0.14) * 24.0;
        return Math.max(2, Math.min(worldHeight - 5, base + (int) Math.round(hills + ridge)));
    }

    @JSExport
    public static int voxelTerrainHeightAt(int bx, int bz) {
        return terrainHeight(bx, bz);
    }

    @JSExport
    public static double voxelGroundAt(double wx, double wz, double maxY) {
        int bx = (int) Math.floor(wx);
        int bz = (int) Math.floor(wz);
        Chunk chunk = chunks.get(chunkKey(Math.floorDiv(bx, CHUNK_SIZE), Math.floorDiv(bz, CHUNK_SIZE)));
        if (chunk == null) return terrainHeight(bx, bz) + 1.0;
        return groundAt(bx, bz, maxY);
    }

    @JSExport
    public static double voxelGroundMaxInBox(double wx, double wz, double halfW, double halfD, double maxY) {
        double y0 = voxelGroundAt(wx, wz, maxY);
        double y1 = voxelGroundAt(wx - halfW, wz - halfD, maxY);
        double y2 = voxelGroundAt(wx + halfW, wz - halfD, maxY);
        double y3 = voxelGroundAt(wx - halfW, wz + halfD, maxY);
        double y4 = voxelGroundAt(wx + halfW, wz + halfD, maxY);
        return Math.max(y0, Math.max(Math.max(y1, y2), Math.max(y3, y4)));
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

    private static long chunkKey(int chunkX, int chunkZ) {
        return ((long) chunkX << 32) | (chunkZ & 0xffffffffL);
    }

    private static void setChunkTreeBlock(Chunk chunk, int startX, int startZ,
            int bx, int by, int bz, byte block) {
        if (bx < startX || bx >= startX + CHUNK_SIZE || bz < startZ || bz >= startZ + CHUNK_SIZE
                || by < 0 || by >= worldHeight) return;
        chunk.set(bx - startX, by, bz - startZ, block, true);
    }

    private static void updateLoadedChunks() {
        int centerX = Math.floorDiv((int) Math.floor(x), CHUNK_SIZE);
        int centerZ = Math.floorDiv((int) Math.floor(z), CHUNK_SIZE);
        if (!initialChunksGenerated) {
            for (int cx = centerX - loadRadius; cx <= centerX + loadRadius; cx++) {
                for (int cz = centerZ - loadRadius; cz <= centerZ + loadRadius; cz++) {
                    if (!chunks.containsKey(chunkKey(cx, cz))) generateChunk(cx, cz);
                }
            }
            initialChunksGenerated = true;
            queuedCenterX = centerX;
            queuedCenterZ = centerZ;
            queuedRadius = loadRadius;
        } else if (centerX != queuedCenterX || centerZ != queuedCenterZ || loadRadius != queuedRadius) {
            chunkQueue.clear();
            queuedChunks.clear();
            List<Long> missing = new ArrayList<>();
            for (int cx = centerX - loadRadius; cx <= centerX + loadRadius; cx++) {
                for (int cz = centerZ - loadRadius; cz <= centerZ + loadRadius; cz++) {
                    long key = chunkKey(cx, cz);
                    if (!chunks.containsKey(key)) missing.add(key);
                }
            }
            Collections.sort(missing, Comparator.comparingInt(key -> {
                int cx = (int) (key >> 32), cz = (int) (long) key;
                int dx = cx - centerX, dz = cz - centerZ;
                return dx * dx + dz * dz;
            }));
            chunkQueue.addAll(missing);
            queuedChunks.addAll(missing);
            queuedCenterX = centerX;
            queuedCenterZ = centerZ;
            queuedRadius = loadRadius;
        }
        if (chunkStreamClock >= 0.20 && !chunkQueue.isEmpty()) {
            long key = chunkQueue.remove(0);
            queuedChunks.remove(key);
            int cx = (int) (key >> 32), cz = (int) (long) key;
            if (!chunks.containsKey(key) && Math.abs(cx - centerX) <= loadRadius
                    && Math.abs(cz - centerZ) <= loadRadius) generateChunk(cx, cz);
            chunkStreamClock = 0;
        }
        Iterator<Map.Entry<Long, Chunk>> iterator = chunks.entrySet().iterator();
        while (iterator.hasNext()) {
            long key = iterator.next().getKey();
            int cx = (int) (key >> 32);
            int cz = (int) key;
            if (Math.abs(cx - centerX) > loadRadius + 1 || Math.abs(cz - centerZ) > loadRadius + 1) {
                iterator.remove();
                chunkRevision++;
            }
        }
    }

    private static boolean isSolidForPlayer(byte b) {
        return b != AIR && b != OPEN_DOOR_BLOCK && b != CROP_BLOCK && b != FRUIT_BUSH_BLOCK;
    }

    private static int groundAt(int bx, int bz, double maxFeetY) {
        int highestReachableBlock = Math.min(worldHeight - 1,
            (int) Math.floor(maxFeetY + 0.001) - 1);
        for (int by = highestReachableBlock; by >= 0; by--) {
            byte block = getBlock(bx, by, bz);
            if (isSolidForPlayer(block)) return by + 1;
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
                    if (isSolidForPlayer(getBlock(bx, by, bz))) return by;
                }
            }
        }
        return -1;
    }

    private static boolean inside(int bx, int by, int bz) {
        return by >= 0 && by < worldHeight;
    }

    private static boolean isTransparentBlock(byte block) {
        return block == LEAVES || block == GLASS;
    }

    private static boolean isVisibleBlock(int bx, int by, int bz, byte block) {
        if (isTransparentBlock(block)) return true;

        byte neighbor = getLoadedBlock(bx - 1, by, bz);
        if (neighbor == AIR || isTransparentBlock(neighbor)) return true;

        neighbor = getLoadedBlock(bx + 1, by, bz);
        if (neighbor == AIR || isTransparentBlock(neighbor)) return true;

        neighbor = getLoadedBlock(bx, by - 1, bz);
        if (neighbor == AIR || isTransparentBlock(neighbor)) return true;

        neighbor = getLoadedBlock(bx, by + 1, bz);
        if (neighbor == AIR || isTransparentBlock(neighbor)) return true;

        neighbor = getLoadedBlock(bx, by, bz - 1);
        if (neighbor == AIR || isTransparentBlock(neighbor)) return true;

        neighbor = getLoadedBlock(bx, by, bz + 1);
        return neighbor == AIR || isTransparentBlock(neighbor);
    }

    /**
     * Reads a block only from chunks that are already loaded.
     * Unlike getBlock(), this method never generates a chunk, so it is safe
     * to use while voxelWorld() is building a snapshot of the loaded chunks.
     */
    private static byte getLoadedBlock(int bx, int by, int bz) {
        if (!inside(bx, by, bz)) return AIR;

        int cx = Math.floorDiv(bx, CHUNK_SIZE);
        int cz = Math.floorDiv(bz, CHUNK_SIZE);
        Chunk chunk = chunks.get(chunkKey(cx, cz));
        if (chunk == null) return AIR;

        return chunk.get(
                Math.floorMod(bx, CHUNK_SIZE),
                by,
                Math.floorMod(bz, CHUNK_SIZE)
        );
    }

    private static String blockKey(int bx, int by, int bz) {
        return bx + "," + by + "," + bz;
    }

    private static byte getBlock(int bx, int by, int bz) {
        if (!inside(bx, by, bz)) return AIR;
        int cx = Math.floorDiv(bx, CHUNK_SIZE);
        int cz = Math.floorDiv(bz, CHUNK_SIZE);
        long key = chunkKey(cx, cz);
        Chunk chunk = chunks.get(key);
        if (chunk == null) {
            generateChunk(cx, cz);
            chunk = chunks.get(key);
        }
        return chunk == null ? AIR : chunk.get(Math.floorMod(bx, CHUNK_SIZE), by, Math.floorMod(bz, CHUNK_SIZE));
    }

    private static void setBlock(int bx, int by, int bz, byte block, boolean tree) {
        if (!inside(bx, by, bz)) return;
        Chunk chunk = chunks.get(chunkKey(Math.floorDiv(bx, CHUNK_SIZE), Math.floorDiv(bz, CHUNK_SIZE)));
        if (chunk != null) {
            int lx = Math.floorMod(bx, CHUNK_SIZE), lz = Math.floorMod(bz, CHUNK_SIZE);
            if (chunk.get(lx, by, lz) == block) return;
            chunk.set(lx, by, lz, block, tree);
            chunk.revision = ++chunkRevision;
        }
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
                    if (isSolidForPlayer(getBlock(bx, by, bz))) return true;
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
        private final int[] columnTop;
        private int revision;

        private Chunk(int height) {
            blocks = new byte[CHUNK_SIZE * height * CHUNK_SIZE];
            treeBlocks = new boolean[blocks.length];
            columnTop = new int[CHUNK_SIZE * CHUNK_SIZE];
            java.util.Arrays.fill(columnTop, -1);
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

        private int topY(int bx, int bz) {
            return columnTop[bx * CHUNK_SIZE + bz];
        }

        private void set(int bx, int by, int bz, byte block, boolean tree) {
            int index = index(bx, by, bz);
            blocks[index] = block;
            treeBlocks[index] = tree;
            if (block != AIR) {
                int column = bx * CHUNK_SIZE + bz;
                if (by > columnTop[column]) columnTop[column] = by;
            }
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

    private static final class GraveContents {
        private final int[] inventory, resources, durability, attachments, canned;
        private final boolean[] crafted;
        private final int cannedCount, armor, backpack, meatFreshness;

        private GraveContents(int[] inventory, int[] resources, boolean[] crafted, int[] durability,
                int[] attachments, int[] canned, int cannedCount, int armor, int backpack, int meatFreshness) {
            this.inventory = inventory.clone(); this.resources = resources.clone();
            this.crafted = crafted.clone(); this.durability = durability.clone();
            this.attachments = attachments.clone(); this.canned = canned.clone();
            this.cannedCount = cannedCount; this.armor = armor; this.backpack = backpack;
            this.meatFreshness = meatFreshness;
        }

        private void restore() {
            System.arraycopy(inventory, 0, Game.inventory, 0, inventory.length);
            System.arraycopy(resources, 0, Game.resources, 0, resources.length);
            System.arraycopy(crafted, 0, Game.crafted, 0, crafted.length);
            System.arraycopy(durability, 0, equipmentDurability, 0, durability.length);
            System.arraycopy(attachments, 0, attachmentCounts, 0, attachments.length);
            System.arraycopy(canned, 0, cannedConditions, 0, canned.length);
            Game.cannedCount = cannedCount; selectedArmor = armor; selectedBackpack = backpack;
            Game.meatFreshness = meatFreshness;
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
            dropMotionRevision++;
        }
    }

    private static Drop createDrop(int bx, int by, int bz, int type, int amount) {
        int id = (int) (Math.random() * Integer.MAX_VALUE);
        while (drops.containsKey(id)) id = (int) (Math.random() * Integer.MAX_VALUE);
        Drop drop = new Drop(id, bx + 0.5, by + 1.25, bz + 0.5, type, amount);
        drops.put(id, drop);
        dropRevision++;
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
            malestarTimer = 0;
            gasoline = Math.max(gasoline, 25);
            return;
        }
        if (malestarTimer > 0) {
            malestarTimer = Math.max(0, malestarTimer - dt);
        }
        if (cannedCount > 0) {
            cannedDecayRemainder += dt / 30.0;
            int decay = (int) cannedDecayRemainder;
            if (decay > 0) {
                cannedDecayRemainder -= decay;
                for (int i = 0; i < cannedCount; i++) cannedConditions[i] = Math.max(0, cannedConditions[i] - decay);
                foodRevision++;
            }
        }
        if (inventory[FRESH_MEAT_SLOT] > 0) {
            meatDecayRemainder += dt / (30.0 / 1.3);
            int decay = (int) meatDecayRemainder;
            if (decay > 0) {
                meatDecayRemainder -= decay;
                meatFreshness = Math.max(0, meatFreshness - decay);
                if (meatFreshness == 0) inventory[FRESH_MEAT_SLOT] = 0;
                foodRevision++;
            }
        } else {
            meatFreshness = 100;
            meatDecayRemainder = 0;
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
        loadRadius = Math.max(2, Math.min(5, chunks));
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
                double baseSpeed = vehicleActive ? vehicleMaxSpeed : ((input & 16) != 0 ? 7.0 : 4.5);
                if (!vehicleActive) baseSpeed *= (1.0 + skillLevels[1] * 0.08);
                if (!vehicleActive && malestarTimer > 0) baseSpeed *= 0.70;
                double speed = baseSpeed * dt;
                double nextX = x + (-Math.sin(yaw) * forward + Math.cos(yaw) * side) * speed;
                double nextZ = z + (-Math.cos(yaw) * forward - Math.sin(yaw) * side) * speed;
                double feetY = y - EYE_HEIGHT;
                {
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
                {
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
            boolean jumpDown = (input & 32) != 0;
            if (jumpDown && !jumpWasDown && grounded && !vehicleActive) {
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
                    int fallDamage = vehicleActive ? 0 : Math.max(0, (int) Math.floor((fallDistance - 3.0) * 10.0));
                    applyDamage(fallDamage);
                }
            } else {
                y = floor;
            }
        } else {
            jumpWasDown = false;
            vehicleActive = false;
        }
        chunkStreamClock += dt;
        updateLoadedChunks();
        updateDropPhysics(dt);
        updateSurvival(dt);
        double attackMultiplier = malestarTimer > 0 ? 0.65 : 1.0;
        return "{\"x\":" + x + ",\"y\":" + y + ",\"z\":" + z
                + ",\"yaw\":" + yaw + ",\"health\":" + health
                + ",\"hunger\":" + hunger + ",\"thirst\":" + thirst
                + ",\"malestar\":" + malestarTimer
                + ",\"attackMultiplier\":" + attackMultiplier + "}";
    }

    @JSExport
    public static String voxelWorld() {
        StringBuilder json = new StringBuilder("[");
        boolean first = true;
        for (Map.Entry<Long, Chunk> entry : new java.util.ArrayList<>(chunks.entrySet())) {
            int chunkX = (int) (entry.getKey() >> 32);
            int chunkZ = (int) (long) entry.getKey();
            int startX = chunkX * CHUNK_SIZE;
            int startZ = chunkZ * CHUNK_SIZE;
            Chunk chunk = entry.getValue();
            for (int localX = 0; localX < CHUNK_SIZE; localX++) {
                for (int localZ = 0; localZ < CHUNK_SIZE; localZ++) {
                    int topY = chunk.topY(localX, localZ);
                    for (int by = 0; by <= topY; by++) {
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
    public static String voxelChunkManifest() {
        StringBuilder json = new StringBuilder("[");
        boolean first = true;
        for (Map.Entry<Long, Chunk> entry : chunks.entrySet()) {
            if (!first) json.append(',');
            first = false;
            json.append("{\"x\":").append((int) (entry.getKey() >> 32))
                    .append(",\"z\":").append((int) (long) entry.getKey())
                    .append(",\"revision\":").append(entry.getValue().revision).append('}');
        }
        return json.append(']').toString();
    }

    @JSExport
    public static String voxelChunkBlocks(int chunkX, int chunkZ) {
        Chunk chunk = chunks.get(chunkKey(chunkX, chunkZ));
        if (chunk == null) return "[]";
        StringBuilder json = new StringBuilder("[");
        boolean first = true;
        int startX = chunkX * CHUNK_SIZE, startZ = chunkZ * CHUNK_SIZE;
        for (int localX = 0; localX < CHUNK_SIZE; localX++) {
            for (int localZ = 0; localZ < CHUNK_SIZE; localZ++) {
                int topY = chunk.topY(localX, localZ);
                for (int by = 0; by <= topY; by++) {
                    byte block = chunk.get(localX, by, localZ);
                    int bx = startX + localX, bz = startZ + localZ;
                    if (block == AIR || !isVisibleBlock(bx, by, bz, block)) continue;
                    if (!first) json.append(',');
                    first = false;
                    json.append("{\"x\":").append(bx).append(",\"y\":").append(by)
                            .append(",\"z\":").append(bz).append(",\"t\":").append(block).append('}');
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
            if (type == GRAVE_BLOCK) {
                GraveContents grave = graves.remove(blockKey(bx, by, bz));
                if (grave != null) grave.restore();
                editedBlocks.put(blockKey(bx, by, bz), AIR);
                chunkRevision++;
                recordEdit(bx, by, bz, false, type);
                return true;
            }
            xpPoints += 10;
            if (type == CROP_BLOCK) {
                createDrop(bx, by, bz, VEG_SLOT, 2 + (skillLevels[3] > 0 ? 1 : 0));
            } else if (type == FRUIT_BUSH_BLOCK) {
                createDrop(bx, by, bz, FRUIT_SLOT, 2 + (skillLevels[3] > 0 ? 1 : 0));
            } else {
                int amount = type == WOOD && crafted[4] ? 2
                        : type == IRON_ORE && pickaxeLevel() >= 3 ? 2
                        : type == COPPER_ORE && crafted[3] ? 2 : 1;
                if (skillLevels[3] > 0 && Math.random() < skillLevels[3] * 0.15) amount++;
                createDrop(bx, by, bz, type, amount);
            }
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
                || type == TORCH_BLOCK || type == LANTERN_BLOCK || type == DOOR_BLOCK
                || type == FORGE_BLOCK || type == CHEST_BLOCK;
    }

    @JSExport
    public static boolean voxelPlantCrop(int bx, int by, int bz, int kind) {
        if (!inside(bx, by, bz) || getBlock(bx, by, bz) != AIR) return false;
        byte below = getBlock(bx, by - 1, bz);
        if (below != GRASS && below != DIRT) return false;
        int slot = kind == 2 ? FRUIT_SLOT : VEG_SLOT;
        if (!creativeMode && inventory[slot] <= 0) return false;
        if (!creativeMode) inventory[slot]--;
        byte block = kind == 2 ? FRUIT_BUSH_BLOCK : CROP_BLOCK;
        setBlock(bx, by, bz, block, false);
        editedBlocks.put(blockKey(bx, by, bz), block);
        chunkRevision++;
        xpPoints += 15;
        return true;
    }

    @JSExport
    public static boolean voxelUseProduce(int kind) {
        int slot = kind == 2 ? FRUIT_SLOT : VEG_SLOT;
        if (inventory[slot] <= 0 || (hunger >= 100 && thirst >= 100)) return false;
        if (!creativeMode) inventory[slot]--;
        hunger = Math.min(100, hunger + (kind == 2 ? 18 : 24));
        thirst = Math.min(100, thirst + (kind == 2 ? 18 : 8));
        return true;
    }

    @JSExport
    public static void voxelAddXp(int amount) {
        if (amount > 0) xpPoints += amount;
    }

    @JSExport
    public static String voxelSkillState() {
        return "{\"xp\":" + xpPoints + ",\"levels\":[" + skillLevels[0] + "," + skillLevels[1]
                + "," + skillLevels[2] + "," + skillLevels[3] + "]}";
    }

    @JSExport
    public static boolean voxelUpgradeSkill(int idx) {
        if (idx < 0 || idx > 3 || skillLevels[idx] >= 5) return false;
        int cost = (skillLevels[idx] + 1) * 50;
        if (!creativeMode && xpPoints < cost) return false;
        if (!creativeMode) xpPoints -= cost;
        skillLevels[idx]++;
        return true;
    }

    @JSExport
    public static boolean voxelIsSolidAt(double wx, double wy, double wz) {
        int bx = (int) Math.floor(wx);
        int by = (int) Math.floor(wy);
        int bz = (int) Math.floor(wz);
        byte b = getBlock(bx, by, bz);
        return b != AIR && b != OPEN_DOOR_BLOCK;
    }

    @JSExport
    public static boolean voxelToggleDoor(int bx, int by, int bz) {
        if (!inside(bx, by, bz)) return false;
        byte b = getBlock(bx, by, bz);
        if (b == DOOR_BLOCK) {
            setBlock(bx, by, bz, OPEN_DOOR_BLOCK, false);
            editedBlocks.put(blockKey(bx, by, bz), OPEN_DOOR_BLOCK);
            chunkRevision++;
            return true;
        }
        if (b == OPEN_DOOR_BLOCK) {
            setBlock(bx, by, bz, DOOR_BLOCK, false);
            editedBlocks.put(blockKey(bx, by, bz), DOOR_BLOCK);
            chunkRevision++;
            return true;
        }
        return false;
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
        if (recipe == 0) {
            selectedPickaxe = 0;
            return true;
        }
        boolean pickaxe = recipe == 3 || recipe == 14 || recipe == 15;
        boolean otherTool = recipe == 2 || recipe == 4 || (recipe >= 19 && recipe <= 28) || recipe == 47;
        if ((!pickaxe && !otherTool) || recipe >= crafted.length || !crafted[recipe]) return false;
        selectedPickaxe = pickaxe ? recipe : 0;
        return true;
    }

    @JSExport
    public static boolean voxelCanMine(int block) {
        return creativeMode || requiredPickaxeLevel(block) <= pickaxeLevel();
    }

    @JSExport
    public static String voxelCreateGrave() {
        int bx = (int) Math.floor(x), bz = (int) Math.floor(z);
        for (int ring = 0; ring <= 3; ring++) {
            for (int ox = -ring; ox <= ring; ox++) for (int oz = -ring; oz <= ring; oz++) {
                if (Math.max(Math.abs(ox), Math.abs(oz)) != ring) continue;
                int gx = bx + ox, gz = bz + oz;
                int gy = groundAt(gx, gz, worldHeight - 1);
                if (gy < 0 || gy >= worldHeight || getBlock(gx, gy, gz) != AIR) continue;
                boolean hasItems = false;
                for (int value : inventory) if (value != 0) { hasItems = true; break; }
                if (!hasItems) for (int value : resources) if (value != 0) { hasItems = true; break; }
                if (!hasItems) for (boolean value : crafted) if (value) { hasItems = true; break; }
                if (!hasItems) return "null";
                graves.put(blockKey(gx, gy, gz), new GraveContents(inventory, resources, crafted,
                        equipmentDurability, attachmentCounts, cannedConditions, cannedCount,
                        selectedArmor, selectedBackpack, meatFreshness));
                java.util.Arrays.fill(inventory, 0);
                java.util.Arrays.fill(resources, 0);
                java.util.Arrays.fill(crafted, false);
                java.util.Arrays.fill(equipmentDurability, 0);
                java.util.Arrays.fill(attachmentCounts, 0);
                java.util.Arrays.fill(cannedConditions, 0);
                cannedCount = 0;
                meatFreshness = 100;
                selectedArmor = 0;
                selectedBackpack = 0;
                selectedPickaxe = 0;
                editedBlocks.put(blockKey(gx, gy, gz), GRAVE_BLOCK);
                setBlock(gx, gy, gz, GRAVE_BLOCK, false);
                chunkRevision++;
                return "{\"x\":" + gx + ",\"y\":" + gy + ",\"z\":" + gz + "}";
            }
        }
        return "null";
    }

    @JSExport
    public static void voxelSetVehicleState(boolean active, double maxSpeed) {
        vehicleActive = active;
        if (maxSpeed > 1.0 && maxSpeed <= 30.0) vehicleMaxSpeed = maxSpeed;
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

    private static void syncCannedSlot() {
        inventory[CANNED_FOOD_SLOT] = cannedCount;
    }

    @JSExport
    public static String voxelCannedFoods() {
        StringBuilder json = new StringBuilder("[");
        for (int index = 0; index < cannedCount; index++) {
            if (index > 0) json.append(',');
            json.append(cannedConditions[index]);
        }
        return json.append(']').toString();
    }

    @JSExport
    public static int voxelDropRevision() { return dropRevision; }

    @JSExport
    public static int voxelDropMotionRevision() { return dropMotionRevision; }

    @JSExport
    public static String voxelSpawnDrop(int type, int amount, double dx, double dy, double dz) {
        if (!inside((int) Math.floor(dx), (int) Math.floor(dy), (int) Math.floor(dz))
                || amount < 1 || amount > 999 || !isValidDropType(type)) return "null";
        int bx = (int) Math.floor(dx), by = (int) Math.floor(dy), bz = (int) Math.floor(dz);
        return dropJson(createDrop(bx, by, bz, type, amount));
    }

    private static boolean isValidDropType(int type) {
        return type == FRESH_MEAT_SLOT || type == DIRTY_WATER_SLOT || type == CANNED_FOOD_SLOT
                || type == FOOD_SLOT || type == VEG_SLOT || type == FRUIT_SLOT || type == IRON_ORE
                || type == COPPER_ORE || type == COAL_ORE;
    }

    @JSExport
    public static int voxelMeatFreshness() { return meatFreshness; }

    @JSExport
    public static int voxelFoodRevision() { return foodRevision; }

    @JSExport
    public static int voxelEatFreshMeat() {
        if (inventory[FRESH_MEAT_SLOT] <= 0 || hunger >= 100) return 0;
        if (!creativeMode) inventory[FRESH_MEAT_SLOT]--;
        hunger = Math.min(100, hunger + (meatFreshness >= 40 ? 38 : 20));
        if (meatFreshness < 35 && !creativeMode && Math.random() < 0.75) {
            malestarTimer = Math.max(malestarTimer, 55.0);
            return 2;
        }
        return 1;
    }

    @JSExport
    public static boolean voxelAddCannedFood(int condition) {
        int clamped = Math.max(1, Math.min(100, condition));
        if (cannedCount >= MAX_CANS) return false;
        if (!creativeMode && !canAddStack(cannedCount, 1, 5)) return false;
        cannedConditions[cannedCount++] = clamped;
        syncCannedSlot();
        return true;
    }

    @JSExport
    public static int voxelEatCannedFood(int index) {
        if (index < 0 || index >= cannedCount) return 0;
        int cond = cannedConditions[index];
        for (int i = index; i < cannedCount - 1; i++) {
            cannedConditions[i] = cannedConditions[i + 1];
        }
        cannedCount--;
        syncCannedSlot();
        hunger = Math.min(100, hunger + (cond >= 50 ? 40 : 28));
        if (cond >= 70) health = Math.min(100, health + 5);
        if (!creativeMode && cond < 45 && Math.random() < 0.60) {
            malestarTimer = Math.max(malestarTimer, 45.0);
            return 2;
        }
        return 1;
    }

    @JSExport
    public static boolean voxelDropCannedFood(int index) {
        if (creativeMode || index < 0 || index >= cannedCount) return false;
        int cond = cannedConditions[index];
        for (int i = index; i < cannedCount - 1; i++) {
            cannedConditions[i] = cannedConditions[i + 1];
        }
        cannedCount--;
        syncCannedSlot();
        int bx = (int) Math.floor(x + Math.sin(yaw) * 1.1);
        int by = Math.max(1, Math.min(worldHeight - 2, (int) Math.floor(y - EYE_HEIGHT)));
        int bz = (int) Math.floor(z + Math.cos(yaw) * 1.1);
        createDrop(bx, by, bz, CANNED_FOOD_SLOT, cond);
        chunkRevision++;
        return true;
    }

    @JSExport
    public static int voxelRemoveCannedFood(int index) {
        if (index < 0 || index >= cannedCount) return 0;
        int cond = cannedConditions[index];
        for (int i = index; i < cannedCount - 1; i++) {
            cannedConditions[i] = cannedConditions[i + 1];
        }
        cannedCount--;
        syncCannedSlot();
        return cond;
    }

    @JSExport
    public static double voxelMalestarRemaining() {
        return malestarTimer;
    }

    @JSExport
    public static void voxelClearMalestar() {
        malestarTimer = 0;
    }

    private static int attachmentIndex(int recipe) {
        if (recipe == 16) return 0;
        if (recipe == 17) return 1;
        if (recipe == 18) return 2;
        if (recipe >= 36 && recipe <= 44) return recipe - 33;
        return -1;
    }

    private static int attachmentRecipe(int index) {
        if (index == 0) return 16;
        if (index == 1) return 17;
        if (index == 2) return 18;
        if (index >= 3 && index < ATTACHMENT_COUNT) return index + 33;
        return -1;
    }

    @JSExport
    public static String voxelAttachments() {
        StringBuilder json = new StringBuilder("[");
        for (int i = 0; i < ATTACHMENT_COUNT; i++) {
            if (i > 0) json.append(',');
            json.append(creativeMode ? Math.max(1, attachmentCounts[i]) : attachmentCounts[i]);
        }
        return json.append(']').toString();
    }

    @JSExport
    public static boolean voxelAddAttachment(int index, int delta) {
        if (index < 0 || index >= ATTACHMENT_COUNT) return false;
        if (creativeMode) return true;
        int next = attachmentCounts[index] + delta;
        if (next < 0 || next > 99) return false;
        if (delta > 0 && !canAddStack(attachmentCounts[index], delta, 4)) return false;
        attachmentCounts[index] = next;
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
        return creativeMode || (nearCraftingTable() && resources[1] >= 2 && resources[2] >= 2
                && canAddStack(inventory[FUEL_CAN_SLOT], 1, 5));
    }

    @JSExport
    public static boolean voxelCraftFuel() {
        if (!voxelCanCraftFuel()) return false;
        if (!creativeMode) {
            resources[1] -= 2;
            resources[2] -= 2;
        }
        inventory[FUEL_CAN_SLOT] = Math.min(99, inventory[FUEL_CAN_SLOT] + 1);
        gasoline = Math.min(99, gasoline + 25);
        return true;
    }

    @JSExport
    public static String voxelVehicleState() {
        return "{\"active\":" + vehicleActive + ",\"fuel\":" + gasoline + "}";
    }

    private static boolean isDurableEquipment(int recipe) {
        return recipe == 2 || recipe == 3 || recipe == 4 || recipe == 14 || recipe == 15
                || (recipe >= 19 && recipe <= 28) || recipe == 47;
    }

    private static int maxDurability(int recipe) {
        if (recipe == 47) return 100;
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
            if (recipe != 47) crafted[recipe] = false;
            if (selectedPickaxe == recipe) selectedPickaxe = 0;
            return 0;
        }
        return equipmentDurability[recipe];
    }

    @JSExport
    public static boolean voxelRepairEquipment(int recipe) {
        if (!isDurableEquipment(recipe) || !crafted[recipe]) return false;
        if (equipmentDurability[recipe] >= maxDurability(recipe)) return false;
        if (!creativeMode && (resources[0] < 1 || resources[2] < 1)) return false;
        if (!creativeMode) {
            resources[0]--;
            resources[2]--;
        }
        equipmentDurability[recipe] = maxDurability(recipe);
        return true;
    }

    @JSExport
    public static boolean voxelForgeAmmo() {
        if (!creativeMode && (resources[1] < 1 || resources[4] < 1 || resources[2] < 1)) return false;
        if (!creativeMode) {
            resources[1]--;
            resources[4]--;
            resources[2]--;
        }
        return true;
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
        return 0;
    }

    @JSExport
    public static boolean voxelEquipArmor(int recipe) {
        if (recipe == 0) {
            selectedArmor = 0;
            return true;
        }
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
    public static int voxelMaxInventorySlots() {
        int bonus = selectedBackpack == 46 ? 16 : selectedBackpack == 45 ? 8 : 0;
        return 32 + bonus;
    }

    @JSExport
    public static int voxelSelectedBackpack() {
        return selectedBackpack;
    }

    @JSExport
    public static boolean voxelEquipBackpack(int recipe) {
        if (recipe == 0) {
            selectedBackpack = 0;
            return true;
        }
        if ((recipe != 45 && recipe != 46) || !crafted[recipe]) return false;
        selectedBackpack = recipe;
        return true;
    }

    @JSExport
    public static int voxelUseDirtyWater() {
        if (inventory[DIRTY_WATER_SLOT] <= 0 || thirst >= 100) return 0;
        if (!creativeMode) inventory[DIRTY_WATER_SLOT]--;
        thirst = Math.min(100, thirst + 25);
        if (!creativeMode && Math.random() < 0.65) {
            malestarTimer = Math.max(malestarTimer, 40.0);
            return 2;
        }
        return 1;
    }

    @JSExport
    public static boolean voxelBoilWater() {
        if (inventory[DIRTY_WATER_SLOT] <= 0 || inventory[CAMPFIRE_SLOT] <= 0) return false;
        if (!creativeMode) inventory[DIRTY_WATER_SLOT]--;
        inventory[WATER_SLOT] = Math.min(99, inventory[WATER_SLOT] + 1);
        return true;
    }

    @JSExport
    public static void voxelTakeMobDamage(int amount) {
        applyDamage(amount);
    }

    @JSExport
    public static void voxelVehicleHit(int amount) {
        if (amount > 0 && amount <= 60) applyDamage(amount);
    }

    @JSExport
    public static void voxelSetCreative(boolean enabled) {
        creativeMode = enabled;
        for (int index = 0; index < inventory.length; index++) inventory[index] = 0;
        for (int index = 0; index < resources.length; index++) resources[index] = 0;
        for (int index = 0; index < crafted.length; index++) crafted[index] = false;
        for (int index = 0; index < discoveredRecipes.length; index++) discoveredRecipes[index] = false;
        for (int index = 0; index < attachmentCounts.length; index++) attachmentCounts[index] = 0;
        cannedCount = 0;
        syncCannedSlot();
        discoveredRecipes[1] = true;
        discoveredRecipes[32] = true;
        discoveredRecipes[45] = true;
        discoveredRecipes[46] = true;
        discoveredRecipes[48] = true;
        selectedPickaxe = 0;
        selectedArmor = 0;
        selectedBackpack = 0;
        malestarTimer = 0;
        health = 100;
        hunger = 100;
        thirst = 100;
        hungerClock = 0;
        thirstClock = 0;
        starvationClock = 0;
        crafted[47] = true;
        equipmentDurability[47] = 100;
        if (!creativeMode) return;
        // Creative mode: do NOT auto-give all blocks; player picks blocks from the Creative Blocks Catalog!
        inventory[MEDKIT_SLOT] = 999;
        inventory[FOOD_SLOT] = 999;
        inventory[WATER_SLOT] = 999;
        inventory[DIRTY_WATER_SLOT] = 20;
        inventory[CAMPFIRE_SLOT] = 10;
        inventory[GRENADE_SLOT] = 999;
        inventory[STICK_SLOT] = 999;
        inventory[FUEL_CAN_SLOT] = 999;
        inventory[BATTERY_SLOT] = 999;
        cannedConditions[0] = 92;
        cannedConditions[1] = 64;
        cannedConditions[2] = 28;
        cannedCount = 3;
        syncCannedSlot();
        for (int index = 0; index < attachmentCounts.length; index++) attachmentCounts[index] = 5;
        for (int index = 0; index < resources.length; index++) resources[index] = 999;
        for (int index = 1; index < crafted.length; index++) crafted[index] = true;
        selectedPickaxe = 3;
        selectedArmor = 31;
        selectedBackpack = 46;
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
        used += ceilStack(inventory[FRESH_MEAT_SLOT], 16);
        used += ceilStack(inventory[GRENADE_SLOT], 5);
        used += ceilStack(inventory[FUEL_CAN_SLOT], 5);
        used += ceilStack(inventory[BATTERY_SLOT], 2);
        used += ceilStack(cannedCount, 5);
        for (int count : attachmentCounts) used += ceilStack(count, 4);
        for (int recipe = 2; recipe < crafted.length; recipe++) {
            if (crafted[recipe] && isEquipmentRecipe(recipe)) used += equipmentSlots(recipe);
        }
        return used;
    }

    private static boolean canAddStack(int current, int amount, int stackSize) {
        return creativeMode || inventoryUsedSlots() - ceilStack(current, stackSize)
                + ceilStack(current + amount, stackSize) <= voxelMaxInventorySlots();
    }

    private static boolean canReceiveDrop(Drop drop) {
        int type = drop.type;
        if (type >= 80 && type < 80 + ATTACHMENT_COUNT) {
            int idx = type - 80;
            return attachmentCounts[idx] + drop.amount <= 99 && canAddStack(attachmentCounts[idx], drop.amount, 4);
        }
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
        if (type == DIRTY_WATER_SLOT) return inventory[DIRTY_WATER_SLOT] + drop.amount <= 999 && canAddStack(inventory[DIRTY_WATER_SLOT], drop.amount, 10);
        if (type == FRESH_MEAT_SLOT) return inventory[FRESH_MEAT_SLOT] + drop.amount <= 999 && canAddStack(inventory[FRESH_MEAT_SLOT], drop.amount, 16);
        if (type == GRENADE_SLOT) return inventory[GRENADE_SLOT] + drop.amount <= 999 && canAddStack(inventory[GRENADE_SLOT], drop.amount, 5);
        if (type == STICK_SLOT) return inventory[STICK_SLOT] + drop.amount <= 999 && canAddStack(inventory[STICK_SLOT], drop.amount, 64);
        if (type == VEG_SLOT) return inventory[VEG_SLOT] + drop.amount <= 999 && canAddStack(inventory[VEG_SLOT], drop.amount, 16);
        if (type == FRUIT_SLOT) return inventory[FRUIT_SLOT] + drop.amount <= 999 && canAddStack(inventory[FRUIT_SLOT], drop.amount, 16);
        if (type == FUEL_CAN_SLOT) return inventory[FUEL_CAN_SLOT] + drop.amount <= 99 && canAddStack(inventory[FUEL_CAN_SLOT], drop.amount, 5);
        if (type == BATTERY_SLOT) return inventory[BATTERY_SLOT] + drop.amount <= 99 && canAddStack(inventory[BATTERY_SLOT], drop.amount, 2);
        if (type == CANNED_FOOD_SLOT) return cannedCount < MAX_CANS && canAddStack(cannedCount, 1, 5);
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
        if (recipe < 1 || recipe > 51) return false;
        if (creativeMode) return true;
        boolean isAttach = attachmentIndex(recipe) >= 0;
        boolean repeatable = recipe == 1 || (recipe >= 8 && recipe <= 11)
                || recipe == 32 || recipe == 33 || recipe == 34 || recipe == 35
                || recipe == 48 || recipe == 49 || recipe == 50 || recipe == 51 || isAttach;
        if (!repeatable && crafted[recipe]) return false;
        if (((recipe >= 2 && recipe <= 7) || (recipe >= 12 && recipe <= 31) || (recipe >= 34 && recipe <= 46)) && !nearCraftingTable()) return false;
        if (recipe == 1 && !canAddStack(inventory[CRAFTING_TABLE], 1, 64)) return false;
        if (recipe == 8 && !canAddStack(inventory[PLANKS], 4, 64)) return false;
        if (recipe == 9 && !canAddStack(inventory[COBBLESTONE], 4, 64)) return false;
        if (recipe == 10 && !canAddStack(inventory[BRICKS], 4, 64)) return false;
        if (recipe == 11 && !canAddStack(inventory[GLASS], 4, 64)) return false;
        if (recipe == 32 && !canAddStack(inventory[STICK_SLOT], 4, 64)) return false;
        if (recipe == 33 && !canAddStack(inventory[TORCH_BLOCK], 4, 64)) return false;
        if (recipe == 34 && !canAddStack(inventory[FUEL_CAN_SLOT], 1, 5)) return false;
        if (recipe == 35 && !canAddStack(inventory[BATTERY_SLOT], 1, 2)) return false;
        if (isAttach) {
            int idx = attachmentIndex(recipe);
            if (!canAddStack(attachmentCounts[idx], 1, 4)) return false;
        }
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
        if (recipe == 13) return resources[0] >= 8 && resources[1] >= 5
                && resources[2] >= 3 && inventory[WOOD] >= 2;
        if (recipe == 14) return inventory[PLANKS] >= 3 && inventory[WOOD] >= 2;
        if (recipe == 15) return inventory[COBBLESTONE] >= 3 && inventory[WOOD] >= 2;
        if (recipe == 16) return resources[0] >= 2 && resources[1] >= 1;
        if (recipe == 17) return resources[0] >= 3 && resources[2] >= 1;
        if (recipe == 18) return resources[0] >= 2 && resources[1] >= 2;
        if (recipe == 32) return inventory[PLANKS] >= 2;
        if (recipe == 33) return inventory[STICK_SLOT] >= 1 && resources[2] >= 1;
        if (recipe == 34) return resources[1] >= 2 && resources[2] >= 2;
        if (recipe == 35) return resources[1] >= 2 && resources[4] >= 2 && resources[2] >= 1;
        if (recipe == 36) return resources[0] >= 2 && resources[1] >= 2;
        if (recipe == 37) return resources[0] >= 3 && resources[1] >= 2 && resources[2] >= 1;
        if (recipe == 38) return resources[0] >= 4 && resources[1] >= 2 && inventory[GLASS] >= 1;
        if (recipe == 39) return resources[0] >= 2 && resources[3] >= 1;
        if (recipe == 40) return resources[0] >= 2 && inventory[PLANKS] >= 1;
        if (recipe == 41) return resources[0] >= 2 && inventory[WOOD] >= 1;
        if (recipe == 42) return resources[1] >= 2 && resources[2] >= 1;
        if (recipe == 43) return resources[0] >= 4 && resources[1] >= 2;
        if (recipe == 44) return resources[0] >= 2 && inventory[PLANKS] >= 2;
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
        if (recipe == 45) return inventory[WOOD] >= 4 && resources[1] >= 2;
        if (recipe == 46) return resources[0] >= 4 && resources[1] >= 2 && inventory[PLANKS] >= 2;
        if (recipe == 48) return inventory[STICK_SLOT] >= 4 && resources[2] >= 2;
        if (recipe == 49) return inventory[PLANKS] >= 4;
        if (recipe == 50) return inventory[STONE] >= 8;
        if (recipe == 51) return inventory[PLANKS] >= 6;
        return false;
    }

    @JSExport
    public static boolean voxelCraft(int recipe) {
        if (!voxelCanCraft(recipe)) return false;
        int attachIdx = attachmentIndex(recipe);
        if (creativeMode) {
            crafted[recipe] = true;
            if (attachIdx >= 0) attachmentCounts[attachIdx] = Math.min(99, attachmentCounts[attachIdx] + 1);
            if (recipe == 34) inventory[FUEL_CAN_SLOT] = Math.min(99, inventory[FUEL_CAN_SLOT] + 1);
            if (recipe == 35) inventory[BATTERY_SLOT] = Math.min(99, inventory[BATTERY_SLOT] + 1);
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
        } else if (recipe == 13) {
            resources[0] -= 8;
            resources[1] -= 5;
            resources[2] -= 3;
            inventory[WOOD] -= 2;
        } else if (recipe == 14) {
            inventory[PLANKS] -= 3;
            inventory[WOOD] -= 2;
        } else if (recipe == 15) {
            inventory[COBBLESTONE] -= 3;
            inventory[WOOD] -= 2;
        } else if (recipe == 16) {
            resources[0] -= 2;
            resources[1]--;
        } else if (recipe == 17) {
            resources[0] -= 3;
            resources[2]--;
        } else if (recipe == 18) {
            resources[0] -= 2;
            resources[1] -= 2;
        } else if (recipe == 19 || recipe == 26) {
            inventory[PLANKS] -= 2;
            inventory[WOOD]--;
        } else if (recipe == 20 || recipe == 24 || recipe == 27) {
            inventory[COBBLESTONE] -= recipe == 24 ? 1 : 2;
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
        } else if (recipe == 34) {
            resources[1] -= 2;
            resources[2] -= 2;
            inventory[FUEL_CAN_SLOT]++;
        } else if (recipe == 35) {
            resources[1] -= 2;
            resources[4] -= 2;
            resources[2]--;
            inventory[BATTERY_SLOT]++;
        } else if (recipe == 36) {
            resources[0] -= 2;
            resources[1] -= 2;
        } else if (recipe == 37) {
            resources[0] -= 3;
            resources[1] -= 2;
            resources[2]--;
        } else if (recipe == 38) {
            resources[0] -= 4;
            resources[1] -= 2;
            inventory[GLASS]--;
        } else if (recipe == 39) {
            resources[0] -= 2;
            resources[3]--;
        } else if (recipe == 40) {
            resources[0] -= 2;
            inventory[PLANKS]--;
        } else if (recipe == 41) {
            resources[0] -= 2;
            inventory[WOOD]--;
        } else if (recipe == 42) {
            resources[1] -= 2;
            resources[2]--;
        } else if (recipe == 43) {
            resources[0] -= 4;
            resources[1] -= 2;
        } else if (recipe == 44) {
            resources[0] -= 2;
            inventory[PLANKS] -= 2;
        } else if (recipe == 45) {
            inventory[WOOD] -= 4;
            resources[1] -= 2;
            selectedBackpack = 45;
        } else if (recipe == 46) {
            resources[0] -= 4;
            resources[1] -= 2;
            inventory[PLANKS] -= 2;
            selectedBackpack = 46;
        } else if (recipe == 48) {
            inventory[STICK_SLOT] -= 4;
            resources[2] -= 2;
            inventory[CAMPFIRE_SLOT]++;
        } else if (recipe == 49) {
            inventory[PLANKS] -= 4;
            inventory[DOOR_BLOCK]++;
        } else if (recipe == 50) {
            inventory[STONE] -= 8;
            inventory[FORGE_BLOCK]++;
        } else if (recipe == 51) {
            inventory[PLANKS] -= 6;
            inventory[CHEST_BLOCK]++;
        }
        crafted[recipe] = true;
        if (attachIdx >= 0) attachmentCounts[attachIdx] = Math.min(99, attachmentCounts[attachIdx] + 1);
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

    @JSExport
    public static boolean voxelCanBuildDefense(int type) {
        if (creativeMode) return type == 1 || type == 2;
        if (type == 1) return inventory[PLANKS] >= 4 && inventory[STICK_SLOT] >= 2 && resources[0] >= 1;
        if (type == 2) return inventory[PLANKS] >= 8 && resources[0] >= 4 && resources[1] >= 2
                && inventory[BATTERY_SLOT] >= 1;
        return false;
    }

    @JSExport
    public static boolean voxelBuildDefense(int type) {
        if (!voxelCanBuildDefense(type)) return false;
        if (creativeMode) return true;
        if (type == 1) {
            inventory[PLANKS] -= 4;
            inventory[STICK_SLOT] -= 2;
            resources[0]--;
        } else {
            inventory[PLANKS] -= 8;
            resources[0] -= 4;
            resources[1] -= 2;
            inventory[BATTERY_SLOT]--;
        }
        return true;
    }

    private static boolean nearCraftingTable() {
        int centerX = (int) x;
        int centerY = (int) (y - 1.65);
        int centerZ = (int) z;
        for (int bx = centerX - 4; bx <= centerX + 4; bx++) {
            for (int bz = centerZ - 4; bz <= centerZ + 4; bz++) {
                for (int by = Math.max(0, centerY - 2); by <= Math.min(worldHeight - 1, centerY + 2); by++) {
                    byte b = getBlock(bx, by, bz);
                    if (b == CRAFTING_TABLE || b == FORGE_BLOCK) return true;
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
    public static int voxelPickupRevision() { return pickupRevision; }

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
                || type <= AIR || type > 91 || amount < 1 || amount > 999) return;
        if (!drops.containsKey(id)) { drops.put(id, new Drop(id, dx, dy, dz, type, amount)); dropRevision++; }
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
        } else if ((itemCode >= 20 && itemCode <= 23) || itemCode == STICK_SLOT
                || itemCode == DIRTY_WATER_SLOT || itemCode == FRESH_MEAT_SLOT
                || itemCode == FUEL_CAN_SLOT || itemCode == BATTERY_SLOT) {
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
        } else if (itemCode >= 80 && itemCode < 80 + ATTACHMENT_COUNT) {
            int idx = itemCode - 80;
            if (attachmentCounts[idx] < amount) return false;
            attachmentCounts[idx] -= amount;
        } else {
            return false;
        }
        int bx = (int) Math.floor(x + Math.sin(yaw) * 1.1);
        int by = Math.max(1, Math.min(worldHeight - 2, (int) Math.floor(y - EYE_HEIGHT)));
        int bz = (int) Math.floor(z + Math.cos(yaw) * 1.1);
        createDrop(bx, by, bz, dropType, amount);
        chunkRevision++;
        return true;
    }

    @JSExport
    public static String voxelCollectDrop(int id) {
        Drop drop = drops.get(id);
        if (drop == null || (!creativeMode && !canReceiveDrop(drop))) return "null";
        drops.remove(id);
        dropRevision++;
        if (!creativeMode) {
            if (drop.type == IRON_ORE) resources[0] = Math.min(999, resources[0] + drop.amount);
            else if (drop.type == COPPER_ORE) resources[1] = Math.min(999, resources[1] + drop.amount);
            else if (drop.type == COAL_ORE) resources[2] = Math.min(999, resources[2] + drop.amount);
            else if (drop.type == TIN_ORE) resources[3] = Math.min(999, resources[3] + drop.amount);
            else if (drop.type == LEAD_ORE) resources[4] = Math.min(999, resources[4] + drop.amount);
            else if (drop.type == URANIUM_ORE) resources[5] = Math.min(999, resources[5] + drop.amount);
            else if ((drop.type >= 20 && drop.type <= 23) || drop.type == STICK_SLOT
                    || drop.type == DIRTY_WATER_SLOT || drop.type == FRESH_MEAT_SLOT
                    || drop.type == FUEL_CAN_SLOT || drop.type == BATTERY_SLOT
                    || drop.type == VEG_SLOT || drop.type == FRUIT_SLOT) {
                inventory[drop.type] = Math.min(999, inventory[drop.type] + drop.amount);
                if (drop.type == FRESH_MEAT_SLOT && meatFreshness == 0) meatFreshness = 100;
            } else if (drop.type == CANNED_FOOD_SLOT) {
                voxelAddCannedFood(drop.amount);
            } else if (drop.type >= 80 && drop.type < 80 + ATTACHMENT_COUNT) {
                int idx = drop.type - 80;
                attachmentCounts[idx] = Math.min(99, attachmentCounts[idx] + drop.amount);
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
        if (drops.remove(id) != null) dropRevision++;
        chunkRevision++;
    }

    @JSExport
    public static int voxelCollectPickup(int id) {
        Pickup pickup = pickups.get(id);
        if (pickup == null) return 0;
        if (!creativeMode && pickup.weapon == 6 && !canAddStack(inventory[MEDKIT_SLOT], pickup.amount, 10)) return 0;
        if (!creativeMode && pickup.weapon == 7 && !canAddStack(inventory[GRENADE_SLOT], pickup.amount, 5)) return 0;
        if (!creativeMode && pickup.weapon == 13 && !canAddStack(inventory[LANTERN_BLOCK], pickup.amount, 32)) return 0;
        if (!creativeMode && pickup.weapon == 14 && (cannedCount >= MAX_CANS || !canAddStack(cannedCount, 1, 5))) return 0;
        if (!creativeMode && pickup.weapon == 15 && !canAddStack(inventory[FUEL_CAN_SLOT], pickup.amount, 5)) return 0;
        if (!creativeMode && pickup.weapon == 16 && !canAddStack(inventory[BATTERY_SLOT], pickup.amount, 2)) return 0;
        if (!creativeMode && pickup.weapon >= 17 && pickup.weapon < 17 + ATTACHMENT_COUNT) {
            int idx = pickup.weapon - 17;
            if (!canAddStack(attachmentCounts[idx], 1, 4)) return 0;
        }
        if (!creativeMode && pickup.weapon >= 8 && pickup.weapon <= 12) {
            int[] recipesForSpace = { 0, 5, 6, 7, 12, 13 };
            int recipeForSpace = recipesForSpace[pickup.weapon - 7];
            if (!crafted[recipeForSpace] && inventoryUsedSlots() + equipmentSlots(recipeForSpace) > 32) return 0;
        }
        pickups.remove(id);
        collectedPickups.add(id);
        pickupRevision++;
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
        if (pickup.weapon == 14) {
            int cond = Math.max(1, Math.min(100, pickup.amount));
            if (!creativeMode) voxelAddCannedFood(cond);
            return -300 - cond;
        }
        if (pickup.weapon == 15) {
            if (!creativeMode) inventory[FUEL_CAN_SLOT] = Math.min(99, inventory[FUEL_CAN_SLOT] + pickup.amount);
            return -400 - pickup.amount;
        }
        if (pickup.weapon == 16) {
            if (!creativeMode) inventory[BATTERY_SLOT] = Math.min(99, inventory[BATTERY_SLOT] + pickup.amount);
            return -500 - pickup.amount;
        }
        if (pickup.weapon >= 17 && pickup.weapon < 17 + ATTACHMENT_COUNT) {
            int idx = pickup.weapon - 17;
            if (!creativeMode) attachmentCounts[idx] = Math.min(99, attachmentCounts[idx] + 1);
            return -600 - attachmentRecipe(idx);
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
        if (pickups.remove(id) != null) pickupRevision++;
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
    public static boolean voxelTransferItemDelta(int code, int delta) {
        if (delta == 0) return false;
        if (code == IRON_ORE || code == COPPER_ORE || code == COAL_ORE
                || code == TIN_ORE || code == LEAD_ORE || code == URANIUM_ORE) {
            int idx = code == IRON_ORE ? 0 : code == COPPER_ORE ? 1
                    : code == COAL_ORE ? 2 : code == TIN_ORE ? 3
                    : code == LEAD_ORE ? 4 : 5;
            if (delta < 0) {
                int remove = -delta;
                if (!creativeMode && resources[idx] < remove) return false;
                if (!creativeMode) resources[idx] -= remove;
                return true;
            }
            if (!creativeMode && (resources[idx] + delta > 999 || !canAddStack(resources[idx], delta, 99))) return false;
            if (!creativeMode) resources[idx] += delta;
            return true;
        }
        if (isPlaceable(code) || code == STICK_SLOT || code == DIRTY_WATER_SLOT || code == FRESH_MEAT_SLOT || (code >= 20 && code <= 23)
                || code == FUEL_CAN_SLOT || code == BATTERY_SLOT) {
            int stackSize = (code == MEDKIT_SLOT || code == FOOD_SLOT || code == WATER_SLOT) ? 10
                    : code == DIRTY_WATER_SLOT ? 10 : code == FRESH_MEAT_SLOT ? 16
                    : (code == GRENADE_SLOT || code == FUEL_CAN_SLOT) ? 5
                    : code == BATTERY_SLOT ? 2 : 64;
            if (delta < 0) {
                int remove = -delta;
                if (!creativeMode && inventory[code] < remove) return false;
                if (!creativeMode) inventory[code] -= remove;
                return true;
            }
            if (!creativeMode && (inventory[code] + delta > 999 || !canAddStack(inventory[code], delta, stackSize))) return false;
            if (code == FRESH_MEAT_SLOT && delta > 0 && inventory[code] == 0) meatFreshness = 100;
            if (!creativeMode) inventory[code] += delta;
            return true;
        }
        if (code >= 40 && code <= 71) {
            int recipe = code - 40;
            if (recipe < 2 || recipe > 31) return false;
            if (delta < 0) {
                if (!creativeMode && !crafted[recipe]) return false;
                if (!creativeMode) {
                    crafted[recipe] = false;
                    equipmentDurability[recipe] = 0;
                    if (selectedPickaxe == recipe) selectedPickaxe = 0;
                    if (selectedArmor == recipe) selectedArmor = 0;
                }
                return true;
            }
            if (crafted[recipe]) return false;
            if (!creativeMode && inventoryUsedSlots() + equipmentSlots(recipe) > 32) return false;
            crafted[recipe] = true;
            if (isDurableEquipment(recipe)) equipmentDurability[recipe] = Math.max(1, delta);
            return true;
        }
        if (code >= 80 && code < 80 + ATTACHMENT_COUNT) {
            return voxelAddAttachment(code - 80, delta);
        }
        return false;
    }

    @JSExport
    public static void voxelMeleeHit(double ax, double ay, double az, boolean sword) {
        voxelMeleeHitScaled(ax, ay, az, sword, 1.0);
    }

    @JSExport
    public static void voxelMeleeHitScaled(double ax, double ay, double az, boolean sword, double damageScale) {
        double dx = ax - x;
        double dy = ay - y;
        double dz = az - z;
        if (dx * dx + dy * dy + dz * dz <= 16) {
            double clamped = Math.max(0.4, Math.min(1.0, damageScale));
            int base = sword ? 40 : 10;
            applyDamage(Math.max(1, (int) Math.round(base * clamped)));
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
        voxelWeaponHitScaled(weapon, 1.0);
    }

    @JSExport
    public static void voxelWeaponHitScaled(int weapon, double damageScale) {
        int damage;
        if (weapon == 1) damage = 34;
        else if (weapon == 2) damage = 14;
        else if (weapon == 3) damage = 58;
        else if (weapon == 4) damage = 12;
        else if (weapon == 5) damage = 82;
        else return;
        double clamped = Math.max(0.4, Math.min(1.0, damageScale));
        applyDamage(Math.max(1, (int) Math.round(damage * clamped)));
    }

    @JSExport
    public static void voxelRespawn() {
        chooseSpawn(true);
        jumpWasDown = false;
        vehicleActive = false;
        malestarTimer = 0;
        health = 100;
        hunger = 100;
        thirst = 100;
        hungerClock = 0;
        thirstClock = 0;
        starvationClock = 0;
        crafted[47] = true;
        equipmentDurability[47] = 100;
    }

    @JSBody(script = "window.startVoxelClient();")
    private static native void startClient();
}
