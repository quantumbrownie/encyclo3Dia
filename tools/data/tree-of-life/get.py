import json,urllib.request,re
S="""Escherichia coli|E. coli|9
Salmonella enterica|Salmonella
Vibrio cholerae|Cholera bacterium
Bacillus subtilis|Hay bacillus
Staphylococcus aureus|Golden staph
Lactobacillus acidophilus|Yoghurt bacteria|6
Clostridium botulinum|Botulism bacterium
Streptomyces coelicolor|Streptomyces, source of antibiotics|5
Mycobacterium tuberculosis|Tuberculosis bacterium
Prochlorococcus marinus|Cyanobacteria, makers of oxygen|9
Nostoc punctiforme|Nostoc
Rickettsia prowazekii|Typhus bacterium
Agrobacterium tumefaciens|Agrobacterium
Thermus aquaticus|Hot spring bacterium|5
Borrelia burgdorferi|Lyme disease bacterium
Helicobacter pylori|Stomach ulcer bacterium
Bacteroides fragilis|Gut bacteria|5
Methanocaldococcus jannaschii|Methane-making archaea|7
Halobacterium salinarum|Salt-loving archaea|6
Sulfolobus acidocaldarius|Acid-loving archaea|6
Thermococcus kodakarensis|Deep-vent archaea
Trypanosoma brucei|Sleeping sickness parasite
Euglena gracilis|Euglena|5
Naegleria fowleri|Brain-eating amoeba
Giardia intestinalis|Giardia
Paramecium tetraurelia|Paramecium|6
Plasmodium falciparum|Malaria parasite|7
Toxoplasma gondii|Toxoplasma
Thalassiosira pseudonana|Diatoms|7
Macrocystis pyrifera|Giant kelp|7
Phytophthora infestans|Potato blight
Emiliania huxleyi|Coccolithophores
Dictyostelium discoideum|Slime mould|6
Amoeba proteus|Amoeba|7
Chondrus crispus|Red algae|6
Porphyra umbilicalis|Nori seaweed
Chlamydomonas reinhardtii|Green algae|6
Volvox carteri|Volvox
Physcomitrella patens|Mosses|7
Marchantia polymorpha|Liverworts
Selaginella moellendorffii|Spikemoss
Equisetum arvense|Horsetail|5
Pteridium aquilinum|Ferns|7
Ginkgo biloba|Ginkgo|6
Cycas revoluta|Cycads
Pinus radiata|Pines|7
Sequoiadendron giganteum|Giant sequoia|7
Wollemia nobilis|Wollemi pine
Amborella trichopoda|Amborella
Nymphaea alba|Water lily|5
Magnolia grandiflora|Magnolia|5
Persea americana|Avocado
Oryza sativa|Rice|7
Triticum aestivum|Wheat
Zea mays|Maize
Musa acuminata|Banana|5
Cocos nucifera|Coconut
Phalaenopsis amabilis|Orchids|5
Vitis vinifera|Grape
Rosa canina|Rose|5
Malus domestica|Apple
Eucalyptus globulus|Eucalyptus|6
Arabidopsis thaliana|Thale cress
Quercus robur|Oak|6
Phaseolus vulgaris|Beans
Acacia pycnantha|Golden wattle
Carnegiea gigantea|Saguaro cactus|5
Helianthus annuus|Sunflower|6
Solanum tuberosum|Potato
Coffea arabica|Coffee|5
Saccharomyces cerevisiae|Baker’s yeast|7
Penicillium chrysogenum|Penicillium|6
Neurospora crassa|Bread mould
Agaricus bisporus|Mushrooms|8
Amanita muscaria|Fly agaric
Armillaria ostoyae|Honey fungus
Rhizopus stolonifer|Black bread mould
Allomyces macrogynus|Water moulds
Monosiga brevicollis|Choanoflagellates|6
Amphimedon queenslandica|Sponges|9
Mnemiopsis leidyi|Comb jellies|8
Trichoplax adhaerens|Placozoans
Aurelia aurita|Jellyfish|9
Hydra vulgaris|Hydra
Acropora millepora|Reef corals|7
Dugesia japonica|Flatworms|5
Lumbricus terrestris|Earthworm|7
Lingula anatina|Lamp shells
Octopus vulgaris|Octopus|8
Architeuthis dux|Giant squid|6
Nautilus pompilius|Nautilus|5
Helix pomatia|Snails|7
Crassostrea gigas|Oysters|5
Caenorhabditis elegans|Roundworms|6
Hypsibius dujardini|Tardigrades|7
Euperipatoides rowelli|Velvet worms
Limulus polyphemus|Horseshoe crab|6
Latrodectus hasselti|Spiders|7
Pandinus imperator|Scorpions|5
Ixodes scapularis|Ticks
Scolopendra subspinipes|Centipedes
Homarus americanus|Lobster|6
Euphausia superba|Krill|5
Daphnia pulex|Water flea
Balanus balanus|Barnacles
Ischnura elegans|Dragonflies and damselflies|6
Periplaneta americana|Cockroach
Locusta migratoria|Locust|5
Magicicada septendecim|Cicadas
Apis mellifera|Honey bee|8
Solenopsis invicta|Ants|7
Tribolium castaneum|Beetles|7
Danaus plexippus|Butterflies|7
Drosophila melanogaster|Fruit fly|6
Aedes aegypti|Mosquito|5
Strongylocentrotus purpuratus|Sea urchins|6
Acanthaster planci|Starfish|7
Saccoglossus kowalevskii|Acorn worms
Branchiostoma floridae|Lancelets|5
Ciona intestinalis|Sea squirts|6
Petromyzon marinus|Lamprey|6
Eptatretus stoutii|Hagfish
Carcharodon carcharias|Great white shark|8
Rhincodon typus|Whale shark|5
Manta birostris|Manta ray|5
Callorhinchus milii|Ghost shark
Acipenser sturio|Sturgeon
Lepisosteus oculatus|Gar
Anguilla anguilla|Eel
Danio rerio|Zebrafish
Salmo salar|Salmon|6
Gadus morhua|Cod
Thunnus albacares|Tuna|5
Hippocampus kuda|Seahorse|6
Amphiprion ocellaris|Clownfish|5
Mola mola|Sunfish
Latimeria chalumnae|Coelacanth|8
Neoceratodus forsteri|Australian lungfish|7
Ambystoma mexicanum|Axolotl|6
Xenopus laevis|African clawed frog
Litoria caerulea|Tree frogs|7
Ichthyophis bannanicus|Caecilians
Sphenodon punctatus|Tuatara|6
Gekko gecko|Geckos|5
Varanus komodoensis|Komodo dragon|7
Python molurus|Python
Naja naja|Cobra|6
Chelonia mydas|Sea turtle|7
Chelonoidis nigra|Giant tortoise|5
Crocodylus porosus|Saltwater crocodile|8
Struthio camelus|Ostrich|6
Dromaius novaehollandiae|Emu|5
Apteryx mantelli|Kiwi|5
Gallus gallus|Chicken|7
Anas platyrhynchos|Duck
Columba livia|Pigeon
Calypte anna|Hummingbirds|5
Aptenodytes forsteri|Emperor penguin|7
Diomedea exulans|Wandering albatross
Tyto alba|Owls|5
Aquila chrysaetos|Eagles|5
Melopsittacus undulatus|Budgerigar|4
Corvus corax|Raven|5
Menura novaehollandiae|Lyrebird
Taeniopygia guttata|Zebra finch
Ornithorhynchus anatinus|Platypus|8
Tachyglossus aculeatus|Echidna|5
Didelphis virginiana|Opossum
Sarcophilus harrisii|Tasmanian devil|5
Phascolarctos cinereus|Koala|7
Macropus rufus|Red kangaroo|8
Vombatus ursinus|Wombat
Bradypus variegatus|Sloth|5
Dasypus novemcinctus|Armadillo
Loxodonta africana|African elephant|8
Trichechus manatus|Manatee
Orycteropus afer|Aardvark
Erinaceus europaeus|Hedgehog
Myotis lucifugus|Bats|7
Canis lupus|Wolf and dog|8
Ursus maritimus|Polar bear|6
Phoca vitulina|Seal
Felis catus|Cat|7
Panthera tigris|Tiger|6
Crocuta crocuta|Hyena
Equus caballus|Horse|7
Diceros bicornis|Rhino|5
Sus scrofa|Pig|5
Bos taurus|Cow|6
Giraffa camelopardalis|Giraffe|6
Camelus dromedarius|Camel
Hippopotamus amphibius|Hippo|6
Balaenoptera musculus|Blue whale|8
Tursiops truncatus|Dolphin|6
Oryctolagus cuniculus|Rabbit|5
Mus musculus|Mouse|7
Hydrochoerus hydrochaeris|Capybara
Tupaia belangeri|Tree shrew
Lemur catta|Lemurs|6
Tarsius syrichta|Tarsier
Cebus capucinus|Capuchin monkey
Macaca mulatta|Macaque|5
Hylobates lar|Gibbon
Pongo abelii|Orangutan|6
Gorilla gorilla|Gorilla|7
Pan troglodytes|Chimpanzee|8
Homo sapiens|Humans|10"""
L=[(l.split('|')+['3'])[:3] for l in S.splitlines()]
def post(p,b):
    r=urllib.request.Request('https://api.opentreeoflife.org/v3/'+p,json.dumps(b).encode(),{'content-type':'application/json'});return json.load(urllib.request.urlopen(r,timeout=120))
res=[]
for i in range(0,len(L),100):
    d=post('tnrs/match_names',{'names':[l[0] for l in L[i:i+100]],'do_approximate_matching':True})
    for l,m in zip(L[i:i+100],d['results']):
        if not m['matches']:print('no match',l);continue
        t=m['matches'][0]['taxon'];res.append([t['ott_id'],l[0],l[1],int(l[2]),t['unique_name']])
        if t['unique_name'].split(' ')[0]!=l[0].split(' ')[0]:print('renamed',l[0],'->',t['unique_name'],[x['taxon']['unique_name'] for x in m['matches'][:4]])
ids=[r[0] for r in res]
while True:
    try:
        d=post('tree_of_life/induced_subtree',{'ott_ids':ids,'label_format':'name_and_id'});break
    except urllib.error.HTTPError as e:
        x=json.load(e);u=x.get('unknown') or {};print(x.get('message'),u);bad=[int(k.replace('ott','')) for k in u];ids=[i for i in ids if i not in bad]
        if not bad:raise
json.dump({'tips':[r for r in res if r[0] in ids],'nwk':d['newick'],'broken':d.get('broken')},open('tree.json','w'),ensure_ascii=False);print(len(ids),len(d['newick']),d.get('broken'))
